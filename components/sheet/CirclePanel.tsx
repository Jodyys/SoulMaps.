import { useState } from 'react';
import { Linking, Pressable, ScrollView, StyleSheet, Text, TextInput, View } from 'react-native';
import type { SheetProps } from './types';
import { Avatar, Card, SectionTitle, formatWhen, palette } from './ui';
import { AppIcon, type IconName } from '../AppIcon';
import { stayLabel } from '../../lib/stayDuration';
import { useLanguage } from '../../lib/i18n';
import { useAppDialog } from '../AppDialog';
import { whatsAppUrl } from '../../lib/contactPhone';

const quickNotes: { icon: IconName; label: string; message: string }[] = [
  { icon: 'heart', label: 'Sayang kamu', message: 'Sayang kamu!' },
  { icon: 'shield-checkmark-outline', label: 'Hati-hati', message: 'Hati-hati ya!' },
  { icon: 'navigate-outline', label: 'Lagi ke sana', message: 'Aku lagi ke sana!' },
  { icon: 'call-outline', label: 'Telepon aku', message: 'Telepon aku ya!' },
];

function distanceMeters(a: { latitude: number; longitude: number }, b: { latitude: number; longitude: number }) {
  const lat = (a.latitude - b.latitude) * 111_320;
  const lng = (a.longitude - b.longitude) * 111_320 * Math.cos(a.latitude * Math.PI / 180);
  return Math.hypot(lat, lng);
}

export function CirclePanel(props: SheetProps) {
  const { t } = useLanguage();
  const showDialog = useAppDialog();
  const [note, setNote] = useState('');
  const [focusedId, setFocusedId] = useState<string | null>(null);
  const own = props.positions.find(point => point.user_id === props.userId);
  const members = [...props.members].sort((a, b) => Number(a.user_id === props.userId) - Number(b.user_id === props.userId));
  const partner = props.members.find(member => member.user_id === focusedId && member.user_id !== props.userId)
    || props.members.find(member => member.user_id !== props.userId);
  const recentPing = props.pings[0];
  const recentEvent = props.events[0];
  const pingMember = props.members.find(member => member.user_id === recentPing?.user_id);
  const eventMember = props.members.find(member => member.user_id === recentEvent?.user_id);
  const eventPlace = props.places.find(place => place.id === recentEvent?.place_id);

  function alert(title: string, message: string) {
    showDialog({ title, message, tone: 'info' });
  }
  function sendNote() {
    const message = note.trim();
    if (!message || props.busy) return;
    props.onSendPing(message);
    setNote('');
  }
  function openPartnerWhatsApp() {
    if (!partner) return;
    const phone = props.phones[partner.user_id];
    if (!phone) return alert('Nomor WhatsApp belum ada', 'Minta ' + partner.nickname + ' mengisi nomor di profil.');
    Linking.openURL(whatsAppUrl(phone)).catch(() => alert('WhatsApp tidak terbuka', 'Periksa aplikasi WhatsApp di ponselmu.'));
  }
  function contact(memberId: string, kind: 'route' | 'call' | 'whatsapp') {
    const member = props.members.find(person => person.user_id === memberId);
    const point = props.positions.find(position => position.user_id === memberId);
    const phone = props.phones[memberId];
    if (kind === 'route' && !point) return alert('Lokasi belum tersedia', (member?.nickname || 'Anggota') + ' belum membagikan lokasi.');
    if (kind !== 'route' && !phone) return alert('Nomor belum ada', 'Minta ' + (member?.nickname || 'anggota') + ' mengisi nomor di profil.');
    const freshOwn = own && Date.now() - Date.parse(own.updated_at) < 10 * 60_000 ? own : null;
    const url = kind === 'route'
      ? `https://www.google.com/maps/dir/?api=1${freshOwn ? `&origin=${freshOwn.latitude},${freshOwn.longitude}` : ''}&destination=${point!.latitude},${point!.longitude}&travelmode=driving`
      : kind === 'call' ? 'tel:' + phone : whatsAppUrl(phone!);
    Linking.openURL(url).catch(() => alert('Aplikasi tidak terbuka', 'Periksa aplikasi tujuan di ponselmu.'));
  }

  return <View style={{ gap: 22, paddingBottom: 10 }}>
    <View>
      <View style={{ flexDirection: 'row', alignItems: 'baseline', justifyContent: 'space-between', marginBottom: 10, paddingHorizontal: 2 }}>
        <Text style={{ color: palette.ink, fontSize: 22, fontWeight: '700', letterSpacing: -0.5 }}>{t('People', 'Orang')}</Text>
        <Pressable accessibilityRole="button" hitSlop={8} onPress={() => alert(t('Invite to circle', 'Undang anggota'), t('Share code ', 'Bagikan kode ') + props.group.invite_code)} style={({ pressed }) => [{ opacity: pressed ? 0.5 : 1 }]}>
          <Text style={{ color: palette.teal, fontSize: 15, fontWeight: '600' }}>{t('Invite', 'Undang')}</Text>
        </Pressable>
      </View>

      <Card flush>
        {members.map((member, index) => {
          const isMe = member.user_id === props.userId;
          const point = props.positions.find(position => position.user_id === member.user_id);
          const fresh = Boolean(point && Date.now() - Date.parse(point.updated_at) < 5 * 60_000);
          const place = point && props.places.find(saved => distanceMeters(saved, point) <= Math.max(saved.radius_m, 150));
          const stay = stayLabel(props.stays[member.user_id]);
          const speed = point?.speed_kmh ?? props.journeys[member.user_id]?.speedKmh ?? 0;
          const status = !point ? t('Location paused', 'Lokasi dijeda')
            : fresh && speed >= 15 ? `${t('Driving', 'Berkendara')} · ${speed} km/h`
            : fresh && speed >= 3 ? `${t('Moving', 'Bergerak')} · ${speed} km/h`
            : place ? `${place.name}${stay ? ' · ' + stay : ''}`
            : stay || formatWhen(point.updated_at);
          const distance = !isMe && own && point ? distanceMeters(own, point) : null;
          const distanceLabel = distance === null ? null : distance < 1000 ? `${Math.round(distance)} m` : `${(distance / 1000).toFixed(1)} km`;
          const selected = focusedId === member.user_id;
          const lowBattery = typeof point?.battery_pct === 'number' && !point.battery_charging && point.battery_pct <= 20;

          return <View key={member.user_id}>
            {index > 0 && <View style={{ height: StyleSheet.hairlineWidth, backgroundColor: palette.line, marginLeft: 70 }} />}
            <Pressable
              accessibilityRole="button"
              onPress={() => { props.onMemberSelect(member.user_id); setFocusedId(selected ? null : member.user_id); }}
              style={({ pressed }) => [{ minHeight: 70, flexDirection: 'row', alignItems: 'center', gap: 12, paddingHorizontal: 14, paddingVertical: 11, backgroundColor: pressed ? '#F2F2F7' : palette.white }]}
            >
              <View>
                <Avatar member={member} uri={props.avatars[member.user_id]} size={44} />
                <View style={{ position: 'absolute', right: -1, bottom: -1, width: 12, height: 12, borderRadius: 6, backgroundColor: fresh ? palette.live : palette.offline, borderWidth: 2, borderColor: palette.white }} />
              </View>
              <View style={{ flex: 1, minWidth: 0 }}>
                <Text numberOfLines={1} style={{ color: palette.ink, fontSize: 16, fontWeight: '600', letterSpacing: -0.3 }}>
                  {member.nickname}{isMe ? ` (${t('You', 'Kamu')})` : ''}
                </Text>
                <Text numberOfLines={1} style={{ color: fresh && speed >= 3 ? palette.teal : palette.muted, fontSize: 13, marginTop: 2 }}>
                  {status}
                </Text>
              </View>
              <View style={{ alignItems: 'flex-end', gap: 2 }}>
                {distanceLabel && <Text style={{ color: palette.ink, fontSize: 14, fontWeight: '600', fontVariant: ['tabular-nums'] }}>{distanceLabel}</Text>}
                {typeof point?.battery_pct === 'number' && <Text style={{ color: lowBattery ? palette.coral : palette.muted, fontSize: 12, fontWeight: '500', fontVariant: ['tabular-nums'] }}>{point.battery_pct}%</Text>}
              </View>
            </Pressable>

            {selected && !isMe && <View style={{ flexDirection: 'row', gap: 8, paddingHorizontal: 14, paddingBottom: 14, paddingTop: 2 }}>
              {([
                { kind: 'route', icon: 'navigate', label: t('Directions', 'Arah'), primary: true },
                { kind: 'call', icon: 'call', label: t('Call', 'Telepon'), primary: false },
                { kind: 'whatsapp', icon: 'logo-whatsapp', label: 'WhatsApp', primary: false },
              ] as const).map(action => <Pressable
                key={action.kind}
                accessibilityRole="button"
                onPress={() => contact(member.user_id, action.kind)}
                style={({ pressed }) => [{
                  flex: 1, minHeight: 40, borderRadius: 11,
                  backgroundColor: action.primary ? palette.teal : palette.soft,
                  flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 5,
                  opacity: pressed ? 0.7 : 1,
                }]}
              >
                <AppIcon name={action.icon} size={15} color={action.primary ? palette.white : palette.ink} />
                <Text style={{ color: action.primary ? palette.white : palette.ink, fontSize: 13, fontWeight: '600' }}>{action.label}</Text>
              </Pressable>)}
            </View>}
          </View>;
        })}
      </Card>
    </View>

    <View style={{ gap: 10 }}>
      <View style={{ flexDirection: 'row', alignItems: 'baseline', justifyContent: 'space-between', paddingHorizontal: 4 }}>
        <Text style={{ color: palette.muted, fontSize: 13, fontWeight: '600' }}>{t('Quick Note', 'Kirim Kabar')}</Text>
        {partner && <Pressable accessibilityRole="button" hitSlop={8} onPress={openPartnerWhatsApp} style={({ pressed }) => [{ opacity: pressed ? 0.5 : 1 }]}>
          <Text style={{ color: palette.teal, fontSize: 13, fontWeight: '600' }}>WhatsApp</Text>
        </Pressable>}
      </View>

      <ScrollView horizontal showsHorizontalScrollIndicator={false} style={{ marginHorizontal: -16 }} contentContainerStyle={{ paddingHorizontal: 16, gap: 8 }}>
        {quickNotes.map(item => <Pressable
          key={item.label}
          accessibilityRole="button"
          disabled={props.busy}
          onPress={() => props.onSendPing(item.message)}
          style={({ pressed }) => [{
            minHeight: 38, flexDirection: 'row', alignItems: 'center', gap: 7,
            paddingHorizontal: 14, borderRadius: 99,
            backgroundColor: palette.white,
            transform: [{ scale: pressed ? 0.94 : 1 }],
            opacity: props.busy ? 0.5 : 1,
          }]}
        >
          <AppIcon name={item.icon} size={15} color={item.icon === 'heart' ? palette.coral : palette.teal} />
          <Text style={{ color: palette.ink, fontSize: 13, fontWeight: '600' }}>{item.label}</Text>
        </Pressable>)}
      </ScrollView>

      <View style={{ flexDirection: 'row', alignItems: 'center', backgroundColor: palette.white, borderRadius: 14, paddingLeft: 14, paddingRight: 6, minHeight: 46 }}>
        <TextInput
          accessibilityLabel={t('Write a short message', 'Tulis pesan singkat')}
          value={note}
          onChangeText={setNote}
          onSubmitEditing={sendNote}
          returnKeyType="send"
          maxLength={100}
          placeholder={t('Message...', 'Tulis kabar...')}
          placeholderTextColor={palette.muted}
          style={{ flex: 1, color: palette.ink, fontSize: 15, paddingVertical: 10 }}
        />
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={t('Send note', 'Kirim kabar')}
          disabled={!note.trim() || props.busy}
          onPress={sendNote}
          style={({ pressed }) => [{
            width: 34, height: 34, borderRadius: 17,
            backgroundColor: note.trim() ? palette.teal : palette.soft,
            alignItems: 'center', justifyContent: 'center',
            opacity: pressed ? 0.72 : 1,
          }]}
        >
          <AppIcon name="arrow-up" size={18} color={note.trim() ? palette.white : palette.muted} />
        </Pressable>
      </View>
    </View>

    {(recentPing || recentEvent) && <View>
      <SectionTitle title={t('Recent', 'Terbaru')} />
      <Card flush>
        {recentPing && <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12, paddingHorizontal: 14, paddingVertical: 12 }}>
          <Avatar member={pingMember || { user_id: '', nickname: '?' }} uri={pingMember ? props.avatars[pingMember.user_id] : undefined} size={36} />
          <View style={{ flex: 1, minWidth: 0 }}>
            <Text numberOfLines={2} style={{ color: palette.ink, fontSize: 14, fontWeight: '500' }}>
              <Text style={{ fontWeight: '600' }}>{pingMember?.nickname || t('Member', 'Anggota')}</Text> {recentPing.message}
            </Text>
            <Text style={{ color: palette.muted, fontSize: 12, marginTop: 2, fontVariant: ['tabular-nums'] }}>{formatWhen(recentPing.created_at)}</Text>
            {recentPing.message.startsWith('SOS:') && typeof recentPing.latitude === 'number' && typeof recentPing.longitude === 'number' && <Pressable accessibilityRole="link" onPress={() => Linking.openURL('https://www.google.com/maps/search/?api=1&query=' + recentPing.latitude + ',' + recentPing.longitude)} style={{ alignSelf: 'flex-start', paddingTop: 6 }}>
              <Text style={{ color: palette.coral, fontSize: 13, fontWeight: '600' }}>{t('Open SOS Location', 'Buka Lokasi SOS')}</Text>
            </Pressable>}
          </View>
        </View>}
        {recentEvent && <>
          {recentPing && <View style={{ height: StyleSheet.hairlineWidth, backgroundColor: palette.line, marginLeft: 62 }} />}
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12, paddingHorizontal: 14, paddingVertical: 12 }}>
            <Avatar member={eventMember || { user_id: '', nickname: '?' }} uri={eventMember ? props.avatars[eventMember.user_id] : undefined} size={36} />
            <View style={{ flex: 1, minWidth: 0 }}>
              <Text numberOfLines={2} style={{ color: palette.ink, fontSize: 14 }}>
                <Text style={{ fontWeight: '600' }}>{eventMember?.nickname || t('Member', 'Anggota')}</Text> {recentEvent.kind === 'arrived' ? t('arrived at', 'tiba di') : t('left', 'pergi dari')} {eventPlace?.name || t('a place', 'tempat')}
              </Text>
              <Text style={{ color: palette.muted, fontSize: 12, marginTop: 2, fontVariant: ['tabular-nums'] }}>{formatWhen(recentEvent.occurred_at)}</Text>
            </View>
          </View>
        </>}
      </Card>
    </View>}
  </View>;
}
