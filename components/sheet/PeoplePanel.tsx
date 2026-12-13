import { useState } from 'react';
import { Linking, Pressable, ScrollView, Text, TextInput, View } from 'react-native';
import type { SheetProps } from './types';
import { Avatar, Card, IconTile, SectionTitle, formatWhen, palette, u } from './ui';
import { AppIcon } from '../AppIcon';
import { stayLabel } from '../../lib/stayDuration';
import { useLanguage } from '../../lib/i18n';
import { useAppDialog } from '../AppDialog';
import { whatsAppUrl } from '../../lib/contactPhone';

function distanceMeters(a: { latitude: number; longitude: number }, b: { latitude: number; longitude: number }) {
  const dLat = (a.latitude - b.latitude) * 111_320;
  const dLng = (a.longitude - b.longitude) * 111_320 * Math.cos(a.latitude * Math.PI / 180);
  return Math.hypot(dLat, dLng);
}

export function PeoplePanel(props: SheetProps) {
  const { t } = useLanguage();
  const showDialog = useAppDialog();
  const [selectedPartner, setSelectedPartner] = useState<string | null>(null);
  const [customPing, setCustomPing] = useState('');
  const current = props.positions.filter(position => Date.now() - Date.parse(position.updated_at) < 5 * 60_000).length;
  const ownPoint = props.positions.find(position => position.user_id === props.userId);
  const recent = props.events[0];
  const recentMember = props.members.find(member => member.user_id === recent?.user_id);
  const recentPlace = props.places.find(place => place.id === recent?.place_id);
  const latestPing = props.pings[0];
  const pingMember = props.members.find(member => member.user_id === latestPing?.user_id);
  const activeJourneys = props.members.filter(member => member.user_id !== props.userId && props.journeys[member.user_id] && props.positions.some(point => point.user_id === member.user_id && Date.now() - Date.parse(point.updated_at) < 3 * 60_000 && (point.speed_kmh == null || point.speed_kmh >= 5)));
  const memberRows = [...props.members].sort((a, b) => Number(a.user_id === props.userId) - Number(b.user_id === props.userId));

  const partner = props.members.find(member => member.user_id === selectedPartner)
    || props.members.find(member => member.user_id !== props.userId);
  const quickPings = [
    { icon: 'heart' as const, color: palette.coral, label: t('Love you', 'Sayang kamu'), message: '❤️ Sayang kamu!' },
    { icon: 'shield-checkmark-outline' as const, color: palette.teal, label: t('Be safe', 'Hati-hati'), message: '🛡️ Hati-hati ya!' },
    { icon: 'car-outline' as const, color: palette.deep, label: t('On my way', 'Lagi ke sana'), message: '🚗 Aku lagi ke sana!' },
    { icon: 'call-outline' as const, color: palette.teal, label: t('Call me', 'Telepon aku'), message: '📞 Telepon aku ya!' },
  ];
  const openWhatsApp = () => {
    if (!partner) return;
    const phone = props.phones[partner.user_id];
    if (!phone) return showDialog({ title: 'Nomor WhatsApp belum ada', message: `Minta ${partner.nickname} mengisi nomor di Pengaturan profil.`, tone: 'info' });
    Linking.openURL(whatsAppUrl(phone)).catch(() => showDialog({ title: 'WhatsApp tidak terbuka', message: 'Periksa aplikasi WhatsApp atau browser di ponselmu.', tone: 'warning' }));
  };

  return <View style={{ gap: 18 }}>
    <View style={{ backgroundColor: palette.white, borderRadius: 20, borderWidth: 1, borderColor: palette.line, padding: 17, gap: 15 }}>
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 14 }}>
        <View style={{ flexDirection: 'row', alignItems: 'center', paddingLeft: props.members.length > 1 ? 9 : 0 }}>
          {memberRows.slice(0, 3).map((member, index) => <View key={member.user_id} style={{ marginLeft: index ? -9 : 0, borderRadius: 24, borderWidth: 2, borderColor: palette.white }}><Avatar member={member} uri={props.avatars[member.user_id]} size={43} /></View>)}
        </View>
        <View style={{ flex: 1, minWidth: 0 }}>
          <Text numberOfLines={1} style={{ color: palette.ink, fontSize: 19, fontWeight: '800', letterSpacing: -0.5 }}>{props.group.name}</Text>
          <Text style={{ color: palette.muted, fontSize: 12, marginTop: 3 }}>{props.members.length} {t('members', 'anggota')} · {current} {t('live now', 'aktif sekarang')}</Text>
        </View>
      </View>
      <Pressable
        accessibilityRole="switch"
        accessibilityState={{ checked: props.sharing }}
        disabled={props.busy}
        onPress={() => props.onSharingChange(!props.sharing)}
        style={({ pressed }) => [{ flexDirection: 'row', alignItems: 'center', gap: 10, minHeight: 43, paddingHorizontal: 12, borderRadius: 12, backgroundColor: props.sharing ? palette.mint : palette.soft, opacity: props.busy ? 0.5 : pressed ? 0.8 : 1 }]}
      >
        <View style={{ width: 7, height: 7, borderRadius: 4, backgroundColor: props.sharing ? palette.teal : palette.muted }} />
        <Text style={{ flex: 1, color: palette.ink, fontSize: 12.5, fontWeight: '700' }}>{props.sharing ? (props.backgroundSharing ? t('Location sharing is active', 'Lokasimu dibagikan otomatis') : t('Sharing while open', 'Berbagi saat aplikasi terbuka')) : t('Location sharing paused', 'Berbagi lokasi dijeda')}</Text>
        <AppIcon name="chevron-forward" size={15} color={palette.muted} />
      </Pressable>
    </View>

    {activeJourneys.map(member => {
      const journey = props.journeys[member.user_id];
      const minutes = Math.max(0, Math.floor((Date.now() - Date.parse(journey.startedAt)) / 60_000));
      return <Pressable key={`journey-${member.user_id}`} accessibilityRole="button" onPress={() => setSelectedPartner(member.user_id)} style={({ pressed }) => [{ flexDirection: 'row', alignItems: 'center', gap: 12, padding: 14, borderRadius: 18, backgroundColor: palette.mint, borderWidth: 1, borderColor: '#D1E9E3' }, pressed && { opacity: 0.76 }]}>
        <View style={{ width: 42, height: 42, borderRadius: 13, backgroundColor: palette.deep, alignItems: 'center', justifyContent: 'center' }}><AppIcon name="car-outline" size={22} color={palette.white} /></View>
        <View style={{ flex: 1, minWidth: 0 }}><Text style={{ color: palette.deep, fontSize: 14, fontWeight: '900' }}>{member.nickname} {t('is on the move', 'sedang di jalan')}</Text><Text style={{ color: palette.muted, fontSize: 11.5, marginTop: 3 }} numberOfLines={1}>{minutes < 1 ? t('Just started', 'Baru berangkat') : `${minutes} ${t('min in motion', 'menit bergerak')}`} · {journey.distanceKm.toFixed(1)} km {t('recorded', 'tercatat')}</Text></View>
        <AppIcon name="chevron-forward" size={16} color={palette.deep} />
      </Pressable>;
    })}

    <View>
      <SectionTitle title={t('People', 'Anggota')} aside={`${props.members.length} ${t('people', 'orang')}`} />
      <View style={{ gap: 9 }}>
      {memberRows.map(member => {
        const isMe = member.user_id === props.userId;
        const expanded = !isMe && selectedPartner === member.user_id;
        const point = props.positions.find(position => position.user_id === member.user_id);
        const fresh = Boolean(point && Date.now() - Date.parse(point.updated_at) < 5 * 60_000);
        const speed = point?.speed_kmh ?? props.journeys[member.user_id]?.speedKmh ?? 0;
        const movingLabel = fresh && speed >= 15
          ? `${t('Driving', 'Berkendara')} · ${speed} km/h`
          : fresh && speed >= 3
            ? `${t('Moving', 'Bergerak')} · ${speed} km/h`
            : null;
        const stay = fresh ? stayLabel(props.stays[member.user_id]) : null;
        const atPlace = point ? props.places.find(place => distanceMeters(point, place) <= Math.max(place.radius_m, 150)) : undefined;
        const awayMeters = !isMe && ownPoint && point ? distanceMeters(ownPoint, point) : null;
        const awayText = awayMeters === null
          ? null
          : `${awayMeters < 1000 ? `${Math.round(awayMeters)} m` : `${(awayMeters / 1000).toFixed(1)} km`} ${t('away', 'jaraknya')}`;
        const battery = point?.battery_pct;
        const charging = Boolean(point?.battery_charging);
        const lowBattery = !charging && typeof battery === 'number' && battery <= 20;

        const statusLine = movingLabel
          ? movingLabel
          : atPlace
            ? `${t('At', 'Di')} ${atPlace.name}${stay ? ` · ${stay}` : ''}`
            : stay || (point ? `${t('Updated', 'Terakhir')} ${formatWhen(point.updated_at)}` : t('Location paused', 'Lokasi dijeda'));

        return <View key={member.user_id} style={{ borderWidth: 1, borderColor: expanded ? '#B7D8D2' : palette.line, borderRadius: 17, backgroundColor: palette.white, overflow: 'hidden' }}>
          <Pressable
            accessibilityRole="button"
            onPress={() => isMe ? props.onRouteChange(member.user_id) : setSelectedPartner(cur => cur === member.user_id ? null : member.user_id)}
            style={({ pressed }) => [{ flexDirection: 'row', alignItems: 'center', gap: 12, paddingHorizontal: 13, paddingVertical: 12 }, pressed && { backgroundColor: palette.soft }]}
          >
            <View>
              <Avatar member={member} uri={props.avatars[member.user_id]} size={isMe ? 42 : 54} ring={fresh ? palette.teal : undefined} />
              <View style={{
                position: 'absolute', right: 0, bottom: 0, width: 12, height: 12, borderRadius: 6,
                backgroundColor: fresh ? '#18A887' : '#B6C6C3',
                borderWidth: 2, borderColor: palette.white,
              }} />
            </View>

            <View style={{ flex: 1, minWidth: 0 }}>
              <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
                <Text numberOfLines={1} style={[u.rowTitle, { flexShrink: 1 }]}>{member.nickname}</Text>
                {isMe && <View style={{ backgroundColor: palette.soft, paddingHorizontal: 7, paddingVertical: 2, borderRadius: 99 }}>
                  <Text style={{ color: palette.muted, fontSize: 10, fontWeight: '800' }}>{t('You', 'Kamu')}</Text>
                </View>}
              </View>
              <Text numberOfLines={1} style={[u.detail, movingLabel ? { color: palette.teal, fontWeight: '700' } : null]}>{statusLine}</Text>
            </View>

            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
              {typeof battery === 'number' && <View style={{
                flexDirection: 'row', alignItems: 'center', gap: 3,
                backgroundColor: lowBattery ? palette.coralSoft : palette.soft,
                paddingHorizontal: 8, paddingVertical: 4, borderRadius: 99,
              }}>
                <AppIcon name={charging ? 'battery-charging-outline' : lowBattery ? 'battery-dead-outline' : 'battery-half-outline'} size={13} color={charging ? palette.teal : lowBattery ? palette.coral : palette.muted} />
                <Text style={{ color: charging ? palette.teal : lowBattery ? palette.coral : palette.ink, fontSize: 11, fontWeight: '800', fontVariant: ['tabular-nums'] }}>{battery}%</Text>
              </View>}
              <AppIcon name={isMe ? 'chevron-forward' : expanded ? 'chevron-up' : 'chevron-down'} size={16} color={palette.muted} />
            </View>
          </Pressable>

          {expanded && <View style={{ paddingHorizontal: 13, paddingBottom: 13, gap: 12, borderTopWidth: 1, borderTopColor: palette.line, paddingTop: 12 }}>
            {awayText && <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6, alignSelf: 'flex-start', backgroundColor: palette.mint, paddingHorizontal: 10, paddingVertical: 5, borderRadius: 99 }}>
              <AppIcon name="compass-outline" size={13} color={palette.deep} />
              <Text style={{ color: palette.deep, fontSize: 11.5, fontWeight: '800', fontVariant: ['tabular-nums'] }}>{awayText}</Text>
            </View>}

            <View style={{ flexDirection: 'row', gap: 8 }}>
              <Pressable accessibilityRole="button" onPress={() => point ? Linking.openURL(`https://www.google.com/maps/dir/?api=1&destination=${point.latitude},${point.longitude}&travelmode=driving`).catch(() => showDialog({ title: 'Google Maps tidak terbuka', message: 'Periksa apakah Google Maps atau browser tersedia di ponsel.', tone: 'warning' })) : showDialog({ title: 'Lokasi belum tersedia', message: `${member.nickname} belum membagikan lokasi. Coba lagi setelah lokasinya muncul di peta.`, tone: 'info' })} style={({ pressed }) => [{ flex: 1, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 5, backgroundColor: palette.deep, borderRadius: 13, paddingVertical: 11 }, pressed && { opacity: 0.78 }]}>
                <AppIcon name="navigate-outline" size={15} color={palette.white} />
                <Text style={{ color: palette.white, fontSize: 12, fontWeight: '900' }}>{t('Directions', 'Arah')}</Text>
              </Pressable>
              <Pressable accessibilityRole="button" onPress={() => props.phones[member.user_id] ? Linking.openURL(`tel:${props.phones[member.user_id]}`).catch(() => showDialog({ title: 'Telepon tidak terbuka', message: 'Periksa aplikasi telepon di ponselmu.', tone: 'warning' })) : showDialog({ title: 'Nomor belum ada', message: `Minta ${member.nickname} mengisi nomor telepon di Pengaturan profil.`, tone: 'info' })} style={({ pressed }) => [{ flex: 1, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 5, backgroundColor: palette.mint, borderRadius: 13, paddingVertical: 11 }, pressed && { opacity: 0.75 }]}>
                <AppIcon name="call-outline" size={15} color={palette.deep} />
                <Text style={{ color: palette.deep, fontSize: 12, fontWeight: '900' }}>{t('Call', 'Telepon')}</Text>
              </Pressable>
              <Pressable accessibilityRole="button" onPress={() => props.phones[member.user_id] ? Linking.openURL(whatsAppUrl(props.phones[member.user_id])).catch(() => showDialog({ title: 'WhatsApp tidak terbuka', message: 'Periksa aplikasi WhatsApp atau browser di ponselmu.', tone: 'warning' })) : showDialog({ title: 'Nomor belum ada', message: `Minta ${member.nickname} mengisi nomor WhatsApp di Pengaturan profil.`, tone: 'info' })} style={({ pressed }) => [{ flex: 1, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 5, backgroundColor: palette.mint, borderRadius: 13, paddingVertical: 11 }, pressed && { opacity: 0.75 }]}>
                <AppIcon name="chatbubble-ellipses-outline" size={15} color={palette.deep} />
                <Text style={{ color: palette.deep, fontSize: 12, fontWeight: '900' }}>WhatsApp</Text>
              </Pressable>
            </View>
          </View>}
        </View>;
      })}
      </View>
    </View>

    {partner && <View>
      <SectionTitle title={t('Send a note', 'Kirim kabar')} aside={t('To the circle', 'Ke seluruh grup')} />
      <Card>
        <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 8 }}>
          {quickPings.map(item => <Pressable key={item.label} accessibilityRole="button" disabled={props.busy} onPress={() => props.onSendPing(item.message)} style={({ pressed }) => [{ minHeight: 40, flexDirection: 'row', alignItems: 'center', gap: 7, paddingHorizontal: 12, backgroundColor: palette.soft, borderRadius: 11, opacity: pressed || props.busy ? 0.65 : 1 }]}><AppIcon name={item.icon} size={16} color={item.color} /><Text style={{ color: palette.ink, fontSize: 12, fontWeight: '700' }}>{item.label}</Text></Pressable>)}
        </ScrollView>
        <View style={{ flexDirection: 'row', gap: 8, marginTop: 13 }}>
          <TextInput style={{ flex: 1, minHeight: 46, borderRadius: 13, borderWidth: 1, borderColor: palette.lineStrong, backgroundColor: palette.white, paddingHorizontal: 13, color: palette.ink, fontSize: 13 }} placeholder={t('Write a short message', 'Tulis pesan singkat')} placeholderTextColor={palette.muted} maxLength={100} value={customPing} onChangeText={setCustomPing} returnKeyType="send" onSubmitEditing={() => { if (customPing.trim()) { props.onSendPing(customPing.trim()); setCustomPing(''); } }} />
          <Pressable accessibilityRole="button" accessibilityLabel={t('Send note', 'Kirim kabar')} disabled={props.busy || !customPing.trim()} onPress={() => { props.onSendPing(customPing.trim()); setCustomPing(''); }} style={({ pressed }) => [{ width: 46, height: 46, borderRadius: 13, backgroundColor: palette.deep, alignItems: 'center', justifyContent: 'center', opacity: props.busy || !customPing.trim() ? 0.4 : pressed ? 0.78 : 1 }]}><AppIcon name="send" size={17} color={palette.white} /></Pressable>
        </View>
        <Pressable accessibilityRole="button" onPress={openWhatsApp} style={({ pressed }) => [{ alignSelf: 'flex-start', minHeight: 36, marginTop: 8, flexDirection: 'row', alignItems: 'center', gap: 7, opacity: pressed ? 0.65 : 1 }]}><AppIcon name="logo-whatsapp" size={17} color={palette.teal} /><Text style={{ color: palette.teal, fontSize: 12, fontWeight: '800' }}>{t('Chat on WhatsApp', `Chat ${partner.nickname} di WhatsApp`)}</Text><AppIcon name="chevron-forward" size={13} color={palette.teal} /></Pressable>
      </Card>
    </View>}

    {(latestPing || recent) && <View>
      <SectionTitle title={t('Recent', 'Terbaru')} />
      <Card flush>
        {latestPing && <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12, paddingHorizontal: 15, paddingVertical: 13 }}>
          <IconTile name={latestPing.message.startsWith('SOS:') ? 'warning' : 'chatbubble-ellipses-outline'} tone={latestPing.message.startsWith('SOS:') ? 'coral' : 'teal'} size={38} />
          <View style={{ flex: 1, minWidth: 0 }}>
            <Text numberOfLines={2} style={u.rowTitle}>
              {pingMember?.nickname || t('Member', 'Anggota')}: <Text style={{ fontWeight: '600' }}>{latestPing.message}</Text>
            </Text>
            <Text style={[u.detail, { fontVariant: ['tabular-nums'] }]}>{formatWhen(latestPing.created_at)}</Text>
            {latestPing.message.startsWith('SOS:') && typeof latestPing.latitude === 'number' && typeof latestPing.longitude === 'number' && <Pressable accessibilityRole="link" onPress={() => Linking.openURL(`https://www.google.com/maps/search/?api=1&query=${latestPing.latitude},${latestPing.longitude}`)} style={{ marginTop: 7, alignSelf: 'flex-start' }}><Text style={{ color: palette.teal, fontSize: 12, fontWeight: '900' }}>{t('Open SOS location', 'Buka lokasi SOS')} ↗</Text></Pressable>}
          </View>
        </View>}
        {recent && <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12, paddingHorizontal: 15, paddingVertical: 13, borderTopWidth: latestPing ? 1 : 0, borderTopColor: palette.line }}>
          <IconTile name={recent.kind === 'arrived' ? 'location' : 'exit-outline'} tone={recent.kind === 'arrived' ? 'teal' : 'coral'} size={38} />
          <View style={{ flex: 1, minWidth: 0 }}>
            <Text numberOfLines={2} style={u.rowTitle}>
              {recentMember?.nickname || t('Member', 'Anggota')} {recent.kind === 'arrived' ? t('arrived at', 'tiba di') : t('left', 'pergi dari')} {recentPlace?.name || t('a place', 'tempat')}
            </Text>
            <Text style={[u.detail, { fontVariant: ['tabular-nums'] }]}>{formatWhen(recent.occurred_at)}</Text>
          </View>
        </View>}
      </Card>
    </View>}
  </View>;
}
