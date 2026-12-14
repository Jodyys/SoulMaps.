import { useState } from 'react';
import { Linking, Pressable, ScrollView, Text, TextInput, View } from 'react-native';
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
  { icon: 'car-outline', label: 'Lagi ke sana', message: 'Aku lagi ke sana!' },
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
  const liveCount = props.positions.filter(point => Date.now() - Date.parse(point.updated_at) < 5 * 60_000).length;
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
    const url = kind === 'route'
      ? 'https://www.google.com/maps/dir/?api=1&destination=' + point!.latitude + ',' + point!.longitude + '&travelmode=driving'
      : kind === 'call' ? 'tel:' + phone : whatsAppUrl(phone!);
    Linking.openURL(url).catch(() => alert('Aplikasi tidak terbuka', 'Periksa aplikasi tujuan di ponselmu.'));
  }

  return <View style={{ gap: 20, paddingBottom: 8 }}>
    <View>
      <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginBottom: 10 }}>
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
          <Text style={{ color: palette.ink, fontSize: 18, fontWeight: '700', letterSpacing: -0.4 }}>{props.group.name}</Text>
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 5, backgroundColor: palette.white, borderWidth: 1, borderColor: palette.line, paddingHorizontal: 8, paddingVertical: 3, borderRadius: 99 }}>
            <View style={{ width: 6, height: 6, borderRadius: 3, backgroundColor: liveCount > 0 ? palette.live : palette.offline }} />
            <Text style={{ color: palette.muted, fontSize: 11, fontWeight: '600', fontVariant: ['tabular-nums'] }}>{liveCount}/{props.members.length}</Text>
          </View>
        </View>
        <Pressable
          accessibilityRole="button"
          onPress={() => alert(t('Invite a member', 'Undang anggota'), t('Share code ', 'Bagikan kode ') + props.group.invite_code)}
          style={({ pressed }) => [{ flexDirection: 'row', alignItems: 'center', gap: 5, paddingHorizontal: 10, paddingVertical: 6, borderRadius: 99, backgroundColor: palette.white, borderWidth: 1, borderColor: palette.line, opacity: pressed ? 0.7 : 1 }]}
        >
          <AppIcon name="person-add-outline" size={14} color={palette.deep} />
          <Text style={{ color: palette.deep, fontSize: 12, fontWeight: '600' }}>{t('Invite', 'Undang')}</Text>
        </Pressable>
      </View>

      <Card flush>
        {members.map((member, index) => {
          const isMe = member.user_id === props.userId;
          const point = props.positions.find(position => position.user_id === member.user_id);
          const fresh = Boolean(point && Date.now() - Date.parse(point.updated_at) < 5 * 60_000);
          const place = point && props.places.find(saved => distanceMeters(saved, point) <= Math.max(saved.radius_m, 150));
          const stay = fresh ? stayLabel(props.stays[member.user_id]) : null;
          const speed = point?.speed_kmh ?? props.journeys[member.user_id]?.speedKmh ?? 0;
          const status = !point ? t('Location paused', 'Lokasi dijeda')
            : fresh && speed >= 15 ? `${t('Driving', 'Berkendara')} · ${speed} km/h`
            : fresh && speed >= 3 ? `${t('Moving', 'Bergerak')} · ${speed} km/h`
            : place ? t('At', 'Di') + ' ' + place.name + (stay ? ' · ' + stay : '')
            : stay || t('Updated', 'Diperbarui') + ' ' + formatWhen(point.updated_at);
          const distance = !isMe && own && point ? distanceMeters(own, point) : null;
          const selected = focusedId === member.user_id;
          const lowBattery = typeof point?.battery_pct === 'number' && !point.battery_charging && point.battery_pct <= 20;

          return <View key={member.user_id} style={{ borderTopWidth: index ? 1 : 0, borderTopColor: palette.line }}>
            <Pressable
              accessibilityRole="button"
              onPress={() => { props.onMemberSelect(member.user_id); setFocusedId(selected ? null : member.user_id); }}
              style={({ pressed }) => [{ minHeight: 72, flexDirection: 'row', alignItems: 'center', gap: 12, paddingHorizontal: 14, paddingVertical: 12, backgroundColor: pressed ? palette.soft : palette.white }]}
            >
              <View>
                <Avatar member={member} uri={props.avatars[member.user_id]} size={46} ring={fresh ? palette.live : undefined} />
                <View style={{ position: 'absolute', right: 0, bottom: 0, width: 11, height: 11, borderRadius: 6, backgroundColor: fresh ? palette.live : palette.offline, borderWidth: 2, borderColor: palette.white }} />
              </View>
              <View style={{ flex: 1, minWidth: 0 }}>
                <Text numberOfLines={1} style={{ color: palette.ink, fontSize: 15, fontWeight: '700', letterSpacing: -0.2 }}>
                  {member.nickname}{isMe ? ` (${t('You', 'Kamu')})` : ''}
                </Text>
                <Text numberOfLines={1} style={{ color: fresh && speed >= 3 ? palette.deep : palette.muted, fontSize: 12.5, fontWeight: fresh && speed >= 3 ? '600' : '400', marginTop: 2 }}>
                  {status}
                </Text>
              </View>
              <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
                {typeof point?.battery_pct === 'number' && <Text style={{ color: lowBattery ? palette.coral : palette.muted, fontSize: 12, fontWeight: '600', fontVariant: ['tabular-nums'] }}>{point.battery_pct}%</Text>}
                <AppIcon name={selected && !isMe ? 'chevron-up' : 'chevron-forward'} size={16} color={palette.muted} />
              </View>
            </Pressable>

            {selected && !isMe && <View style={{ paddingHorizontal: 14, paddingBottom: 14, gap: 10, backgroundColor: '#FAF9F6' }}>
              {distance !== null && <Text style={{ color: palette.muted, fontSize: 12, fontWeight: '500', fontVariant: ['tabular-nums'], paddingTop: 4 }}>
                {distance < 1000 ? `${Math.round(distance)} m` : `${(distance / 1000).toFixed(1)} km`} {t('away', 'dari kamu')}
              </Text>}
              <View style={{ flexDirection: 'row', gap: 8 }}>
                {([
                  { kind: 'route', icon: 'navigate-outline', label: t('Directions', 'Arah'), primary: true },
                  { kind: 'call', icon: 'call-outline', label: t('Call', 'Telepon'), primary: false },
                  { kind: 'whatsapp', icon: 'logo-whatsapp', label: 'WhatsApp', primary: false },
                ] as const).map(action => <Pressable
                  key={action.kind}
                  accessibilityRole="button"
                  onPress={() => contact(member.user_id, action.kind)}
                  style={({ pressed }) => [{
                    flex: 1, minHeight: 42, borderRadius: 11,
                    backgroundColor: action.primary ? palette.deep : palette.white,
                    borderWidth: action.primary ? 0 : 1, borderColor: palette.lineStrong,
                    flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 5,
                    opacity: pressed ? 0.72 : 1,
                  }]}
                >
                  <AppIcon name={action.icon} size={15} color={action.primary ? palette.white : palette.ink} />
                  <Text style={{ color: action.primary ? palette.white : palette.ink, fontSize: 12.5, fontWeight: '600' }}>{action.label}</Text>
                </Pressable>)}
              </View>
            </View>}
          </View>;
        })}
      </Card>
    </View>

    <View style={{ gap: 10 }}>
      <SectionTitle title={t('Quick note', 'Kirim kabar')} />
      <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 8 }}>
        {quickNotes.map(item => <Pressable
          key={item.label}
          accessibilityRole="button"
          disabled={props.busy}
          onPress={() => props.onSendPing(item.message)}
          style={({ pressed }) => [{
            minHeight: 38, flexDirection: 'row', alignItems: 'center', gap: 6,
            paddingHorizontal: 13, borderRadius: 99,
            backgroundColor: palette.white, borderWidth: 1, borderColor: palette.line,
            opacity: pressed || props.busy ? 0.65 : 1,
          }]}
        >
          <AppIcon name={item.icon} size={14} color={item.icon === 'heart' ? palette.coral : palette.deep} />
          <Text style={{ color: palette.ink, fontSize: 12.5, fontWeight: '600' }}>{item.label}</Text>
        </Pressable>)}
      </ScrollView>
      <View style={{ flexDirection: 'row', gap: 8 }}>
        <TextInput
          accessibilityLabel={t('Write a short message', 'Tulis pesan singkat')}
          value={note}
          onChangeText={setNote}
          onSubmitEditing={sendNote}
          returnKeyType="send"
          maxLength={100}
          placeholder={t('Write a short note...', 'Tulis kabar singkat...')}
          placeholderTextColor={palette.muted}
          style={{ flex: 1, minHeight: 46, paddingHorizontal: 14, borderWidth: 1, borderColor: palette.lineStrong, borderRadius: 12, backgroundColor: palette.white, color: palette.ink, fontSize: 14 }}
        />
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={t('Send note', 'Kirim kabar')}
          disabled={!note.trim() || props.busy}
          onPress={sendNote}
          style={({ pressed }) => [{
            width: 46, height: 46, alignItems: 'center', justifyContent: 'center', borderRadius: 12,
            backgroundColor: note.trim() ? palette.deep : palette.soft,
            opacity: pressed ? 0.78 : 1,
          }]}
        >
          <AppIcon name="send" size={17} color={note.trim() ? palette.white : palette.muted} />
        </Pressable>
      </View>
      {partner && <Pressable accessibilityRole="button" onPress={openPartnerWhatsApp} style={({ pressed }) => [{ alignSelf: 'flex-start', flexDirection: 'row', alignItems: 'center', gap: 6, paddingVertical: 4, opacity: pressed ? 0.65 : 1 }]}>
        <AppIcon name="logo-whatsapp" size={15} color={palette.deep} />
        <Text style={{ color: palette.deep, fontSize: 12.5, fontWeight: '600' }}>{t('Open WhatsApp with', 'Chat WhatsApp')} {partner.nickname}</Text>
      </Pressable>}
    </View>

    {(recentPing || recentEvent) && <View>
      <SectionTitle title={t('Recent', 'Terbaru')} />
      <Card flush>
        {recentPing && <View style={{ flexDirection: 'row', alignItems: 'center', gap: 11, paddingHorizontal: 14, paddingVertical: 12 }}>
          <Avatar member={pingMember || { user_id: '', nickname: '?' }} uri={pingMember ? props.avatars[pingMember.user_id] : undefined} size={36} />
          <View style={{ flex: 1, minWidth: 0 }}>
            <Text numberOfLines={2} style={{ color: palette.ink, fontSize: 13.5, fontWeight: '600' }}>
              {pingMember?.nickname || t('Member', 'Anggota')}: <Text style={{ fontWeight: '400' }}>{recentPing.message}</Text>
            </Text>
            <Text style={{ color: palette.muted, fontSize: 11.5, marginTop: 2, fontVariant: ['tabular-nums'] }}>{formatWhen(recentPing.created_at)}</Text>
            {recentPing.message.startsWith('SOS:') && typeof recentPing.latitude === 'number' && typeof recentPing.longitude === 'number' && <Pressable accessibilityRole="link" onPress={() => Linking.openURL('https://www.google.com/maps/search/?api=1&query=' + recentPing.latitude + ',' + recentPing.longitude)} style={{ alignSelf: 'flex-start', paddingTop: 6 }}>
              <Text style={{ color: palette.coral, fontSize: 12, fontWeight: '700' }}>{t('Open SOS location', 'Buka lokasi SOS')}</Text>
            </Pressable>}
          </View>
        </View>}
        {recentEvent && <View style={{ flexDirection: 'row', alignItems: 'center', gap: 11, paddingHorizontal: 14, paddingVertical: 12, borderTopWidth: recentPing ? 1 : 0, borderTopColor: palette.line }}>
          <Avatar member={eventMember || { user_id: '', nickname: '?' }} uri={eventMember ? props.avatars[eventMember.user_id] : undefined} size={36} />
          <View style={{ flex: 1, minWidth: 0 }}>
            <Text numberOfLines={2} style={{ color: palette.ink, fontSize: 13.5, fontWeight: '600' }}>
              {eventMember?.nickname || t('Member', 'Anggota')} {recentEvent.kind === 'arrived' ? t('arrived at', 'tiba di') : t('left', 'pergi dari')} {eventPlace?.name || t('a place', 'tempat')}
            </Text>
            <Text style={{ color: palette.muted, fontSize: 11.5, marginTop: 2, fontVariant: ['tabular-nums'] }}>{formatWhen(recentEvent.occurred_at)}</Text>
          </View>
        </View>}
      </Card>
    </View>}
  </View>;
}
