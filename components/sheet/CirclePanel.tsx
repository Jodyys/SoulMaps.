import { useState } from 'react';
import { Linking, Pressable, ScrollView, Text, TextInput, View } from 'react-native';
import type { SheetProps } from './types';
import { Avatar, formatWhen, palette } from './ui';
import { AppIcon, type IconName } from '../AppIcon';
import { stayLabel } from '../../lib/stayDuration';
import { useLanguage } from '../../lib/i18n';
import { useAppDialog } from '../AppDialog';
import { whatsAppUrl } from '../../lib/contactPhone';

const quickNotes: { icon: IconName; label: string; message: string }[] = [
  { icon: 'heart', label: 'Sayang kamu', message: '❤️ Sayang kamu!' },
  { icon: 'shield-checkmark-outline', label: 'Hati-hati', message: '🛡️ Hati-hati ya!' },
  { icon: 'car-outline', label: 'Lagi ke sana', message: '🚗 Aku lagi ke sana!' },
  { icon: 'call-outline', label: 'Telepon aku', message: '📞 Telepon aku ya!' },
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
    const url = kind === 'route'
      ? 'https://www.google.com/maps/dir/?api=1&destination=' + point!.latitude + ',' + point!.longitude + '&travelmode=driving'
      : kind === 'call' ? 'tel:' + phone : whatsAppUrl(phone!);
    Linking.openURL(url).catch(() => alert('Aplikasi tidak terbuka', 'Periksa aplikasi tujuan di ponselmu.'));
  }

  return <View style={{ paddingBottom: 8 }}>
    <View style={{ backgroundColor: palette.deep, borderRadius: 20, padding: 20, marginBottom: 20, minHeight: 142, justifyContent: 'space-between' }}>
      <View style={{ flexDirection: 'row', alignItems: 'flex-start', justifyContent: 'space-between', gap: 16 }}>
        <View style={{ flex: 1 }}>
          <Text style={{ color: '#BCE4DE', fontSize: 12, fontWeight: '600' }}>{t('Your circle', 'Lingkaranmu')}</Text>
          <Text numberOfLines={1} style={{ color: palette.white, fontSize: 28, fontWeight: '700', letterSpacing: -0.9, marginTop: 5 }}>{props.group.name}</Text>
        </View>
        <View style={{ flexDirection: 'row', paddingRight: 4 }}>
          {members.slice(0, 3).map((member, index) => <View key={member.user_id} style={{ marginLeft: index ? -13 : 0, borderWidth: 2, borderColor: palette.deep, borderRadius: 25 }}><Avatar member={member} uri={props.avatars[member.user_id]} size={42} /></View>)}
        </View>
      </View>
      <Text style={{ color: '#BCE4DE', fontSize: 13 }}>{props.members.length} {t('people connected', 'orang terhubung')}</Text>
    </View>
    <View style={{ flexDirection: 'row', alignItems: 'baseline', justifyContent: 'space-between', marginBottom: 10 }}>
      <Text style={{ color: palette.ink, fontSize: 19, fontWeight: '700' }}>{t('People', 'Anggota')}</Text>
      <Text style={{ color: palette.muted, fontSize: 12 }}>{t('Tap to see actions', 'Ketuk untuk aksi')}</Text>
    </View>

    <View style={{ borderTopWidth: 1, borderBottomWidth: 1, borderColor: palette.line }}>
      {members.map((member, index) => {
        const isMe = member.user_id === props.userId;
        const point = props.positions.find(position => position.user_id === member.user_id);
        const fresh = Boolean(point && Date.now() - Date.parse(point.updated_at) < 5 * 60_000);
        const place = point && props.places.find(saved => distanceMeters(saved, point) <= Math.max(saved.radius_m, 150));
        const stay = fresh ? stayLabel(props.stays[member.user_id]) : null;
        const speed = point?.speed_kmh ?? props.journeys[member.user_id]?.speedKmh ?? 0;
        const status = !point ? t('Location paused', 'Lokasi dijeda')
          : fresh && speed >= 5 ? t('On the move', 'Sedang bergerak')
          : place ? t('At', 'Di') + ' ' + place.name + (stay ? ' · ' + stay : '')
          : stay || t('Updated', 'Diperbarui') + ' ' + formatWhen(point.updated_at);
        const distance = !isMe && own && point ? distanceMeters(own, point) : null;
        const selected = focusedId === member.user_id;
        return <View key={member.user_id} style={{ borderTopWidth: index ? 1 : 0, borderTopColor: palette.line }}>
          <Pressable accessibilityRole="button" onPress={() => { props.onMemberSelect(member.user_id); setFocusedId(selected ? null : member.user_id); }} style={({ pressed }) => [{ minHeight: 84, flexDirection: 'row', alignItems: 'center', gap: 13, backgroundColor: pressed ? palette.soft : palette.white }]}>
            <Avatar member={member} uri={props.avatars[member.user_id]} size={54} ring={fresh ? palette.teal : undefined} />
            <View style={{ flex: 1, minWidth: 0 }}>
              <Text numberOfLines={1} style={{ color: palette.ink, fontSize: 16, fontWeight: '700' }}>{member.nickname}{isMe ? ' · ' + t('You', 'Kamu') : ''}</Text>
              <Text numberOfLines={1} style={{ color: fresh ? palette.deep : palette.muted, fontSize: 12, marginTop: 5 }}>{status}</Text>
            </View>
            {typeof point?.battery_pct === 'number' && <Text style={{ color: point.battery_pct <= 20 ? palette.coral : palette.muted, fontSize: 12, fontWeight: '700' }}>{point.battery_pct}%</Text>}
            <AppIcon name={selected ? 'chevron-up' : 'chevron-forward'} size={17} color={palette.muted} />
          </Pressable>
          {selected && !isMe && <View style={{ paddingBottom: 15, gap: 12 }}>
            {distance !== null && <Text style={{ color: palette.muted, fontSize: 12 }}>{distance < 1000 ? Math.round(distance) + ' m' : (distance / 1000).toFixed(1) + ' km'} {t('away', 'dari kamu')}</Text>}
            <View style={{ flexDirection: 'row', gap: 8 }}>
              {([
                { kind: 'route', icon: 'navigate-outline', label: t('Directions', 'Arah') },
                { kind: 'call', icon: 'call-outline', label: t('Call', 'Telepon') },
                { kind: 'whatsapp', icon: 'logo-whatsapp', label: 'WhatsApp' },
              ] as const).map(action => <Pressable key={action.kind} accessibilityRole="button" onPress={() => contact(member.user_id, action.kind)} style={({ pressed }) => [{ flex: 1, minHeight: 44, borderRadius: 11, borderWidth: 1, borderColor: palette.lineStrong, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 5, opacity: pressed ? 0.65 : 1 }]}>
                <AppIcon name={action.icon} size={15} color={palette.deep} />
                <Text style={{ color: palette.deep, fontSize: 12, fontWeight: '700' }}>{action.label}</Text>
              </Pressable>)}
            </View>
          </View>}
        </View>;
      })}
    </View>

    <Pressable accessibilityRole="button" onPress={() => alert(t('Invite a member', 'Undang anggota'), t('Share code ', 'Bagikan kode ') + props.group.invite_code)} style={({ pressed }) => [{ minHeight: 50, flexDirection: 'row', alignItems: 'center', gap: 9, opacity: pressed ? 0.65 : 1 }]}>
      <AppIcon name="person-add-outline" size={17} color={palette.teal} />
      <Text style={{ color: palette.teal, fontSize: 13, fontWeight: '700' }}>{t('Invite a member', 'Undang anggota')}</Text>
    </Pressable>

    <View style={{ height: 1, backgroundColor: palette.line, marginVertical: 12 }} />
    <Text style={{ color: palette.ink, fontSize: 19, fontWeight: '700', marginBottom: 12 }}>{t('Send a note', 'Kirim kabar')}</Text>
    <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 8, paddingBottom: 4 }}>
      {quickNotes.map(item => <Pressable key={item.label} accessibilityRole="button" disabled={props.busy} onPress={() => props.onSendPing(item.message)} style={({ pressed }) => [{ minHeight: 42, flexDirection: 'row', alignItems: 'center', gap: 7, paddingHorizontal: 12, borderRadius: 11, backgroundColor: palette.soft, opacity: pressed || props.busy ? 0.6 : 1 }]}>
        <AppIcon name={item.icon} size={17} color={palette.teal} />
        <Text style={{ color: palette.ink, fontSize: 12, fontWeight: '600' }}>{item.label}</Text>
      </Pressable>)}
    </ScrollView>
    <View style={{ flexDirection: 'row', gap: 9, marginTop: 11 }}>
      <TextInput accessibilityLabel={t('Write a short message', 'Tulis pesan singkat')} value={note} onChangeText={setNote} onSubmitEditing={sendNote} returnKeyType="send" maxLength={100} placeholder={t('Write a short message', 'Tulis pesan singkat')} placeholderTextColor={palette.muted} style={{ flex: 1, minHeight: 48, paddingHorizontal: 14, borderWidth: 1, borderColor: palette.lineStrong, borderRadius: 11, color: palette.ink, fontSize: 14 }} />
      <Pressable accessibilityRole="button" accessibilityLabel={t('Send note', 'Kirim kabar')} disabled={!note.trim() || props.busy} onPress={sendNote} style={({ pressed }) => [{ width: 48, height: 48, alignItems: 'center', justifyContent: 'center', borderRadius: 11, backgroundColor: note.trim() ? palette.teal : palette.lineStrong, opacity: pressed ? 0.7 : 1 }]}><AppIcon name="send" size={18} color={palette.white} /></Pressable>
    </View>
    {partner && <Pressable accessibilityRole="button" onPress={openPartnerWhatsApp} style={({ pressed }) => [{ minHeight: 44, flexDirection: 'row', alignItems: 'center', gap: 8, opacity: pressed ? 0.65 : 1 }]}><AppIcon name="logo-whatsapp" size={17} color={palette.teal} /><Text style={{ color: palette.teal, fontSize: 13, fontWeight: '700' }}>{t('Chat on WhatsApp', 'Chat di WhatsApp')}</Text></Pressable>}

    {(recentPing || recentEvent) && <View style={{ marginTop: 18 }}>
      <Text style={{ color: palette.ink, fontSize: 19, fontWeight: '700', marginBottom: 10 }}>{t('Recent', 'Terbaru')}</Text>
      <View style={{ borderTopWidth: 1, borderBottomWidth: 1, borderColor: palette.line }}>
        {recentPing && <View style={{ flexDirection: 'row', alignItems: 'center', gap: 11, minHeight: 65 }}><Avatar member={pingMember || { user_id: '', nickname: '?' }} uri={pingMember ? props.avatars[pingMember.user_id] : undefined} size={38} /><View style={{ flex: 1 }}><Text numberOfLines={2} style={{ color: palette.ink, fontSize: 13, fontWeight: '600' }}>{pingMember?.nickname || t('Member', 'Anggota')}: {recentPing.message}</Text><Text style={{ color: palette.muted, fontSize: 11, marginTop: 3 }}>{formatWhen(recentPing.created_at)}</Text>{recentPing.message.startsWith('SOS:') && typeof recentPing.latitude === 'number' && typeof recentPing.longitude === 'number' && <Pressable accessibilityRole="link" onPress={() => Linking.openURL('https://www.google.com/maps/search/?api=1&query=' + recentPing.latitude + ',' + recentPing.longitude)} style={{ alignSelf: 'flex-start', paddingVertical: 8 }}><Text style={{ color: palette.teal, fontSize: 12, fontWeight: '700' }}>{t('Open SOS location', 'Buka lokasi SOS')}</Text></Pressable>}</View></View>}
        {recentEvent && <View style={{ flexDirection: 'row', alignItems: 'center', gap: 11, minHeight: 65, borderTopWidth: recentPing ? 1 : 0, borderTopColor: palette.line }}><Avatar member={eventMember || { user_id: '', nickname: '?' }} uri={eventMember ? props.avatars[eventMember.user_id] : undefined} size={38} /><View style={{ flex: 1 }}><Text numberOfLines={2} style={{ color: palette.ink, fontSize: 13, fontWeight: '600' }}>{eventMember?.nickname || t('Member', 'Anggota')} {recentEvent.kind === 'arrived' ? t('arrived at', 'tiba di') : t('left', 'pergi dari')} {eventPlace?.name || t('a place', 'tempat')}</Text><Text style={{ color: palette.muted, fontSize: 11, marginTop: 3 }}>{formatWhen(recentEvent.occurred_at)}</Text></View></View>}
      </View>
    </View>}
  </View>;
}
