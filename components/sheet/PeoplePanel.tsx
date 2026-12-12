import { useState } from 'react';
import { Linking, Pressable, ScrollView, Text, TextInput, View } from 'react-native';
import type { SheetProps } from './types';
import { Avatar, Card, IconTile, SectionTitle, SettingRow, formatWhen, palette, u } from './ui';
import { AppIcon } from '../AppIcon';
import { stayLabel } from '../../lib/stayDuration';
import { useLanguage } from '../../lib/i18n';

function distanceMeters(a: { latitude: number; longitude: number }, b: { latitude: number; longitude: number }) {
  const dLat = (a.latitude - b.latitude) * 111_320;
  const dLng = (a.longitude - b.longitude) * 111_320 * Math.cos(a.latitude * Math.PI / 180);
  return Math.hypot(dLat, dLng);
}

export function PeoplePanel(props: SheetProps) {
  const { t } = useLanguage();
  const [selectedPartner, setSelectedPartner] = useState<string | null>(null);
  const [customPing, setCustomPing] = useState('');
  const current = props.positions.filter(position => Date.now() - Date.parse(position.updated_at) < 5 * 60_000).length;
  const ownPoint = props.positions.find(position => position.user_id === props.userId);
  const recent = props.events[0];
  const recentMember = props.members.find(member => member.user_id === recent?.user_id);
  const recentPlace = props.places.find(place => place.id === recent?.place_id);
  const latestPing = props.pings[0];
  const pingMember = props.members.find(member => member.user_id === latestPing?.user_id);

  const quickPings = [
    { icon: 'heart' as const, color: palette.coral, label: 'Love you!' },
    { icon: 'shield-checkmark-outline' as const, color: palette.teal, label: 'Be Safe' },
    { icon: 'car-outline' as const, color: palette.deep, label: 'On The Way!' },
    { icon: 'call-outline' as const, color: palette.teal, label: 'Call Me' },
  ];

  return <View style={{ gap: 18 }}>
    <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 12 }}>
      <View style={{ flex: 1, minWidth: 0 }}>
        <Text style={u.eyebrow}>SOULMAPS</Text>
        <Text numberOfLines={1} style={u.title}>{props.group.name}</Text>
      </View>
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6, backgroundColor: '#E3F5F1', borderRadius: 99, paddingHorizontal: 12, paddingVertical: 6 }}>
        <View style={{ width: 7, height: 7, borderRadius: 4, backgroundColor: current > 0 ? palette.teal : '#9EB3AF' }} />
        <Text style={{ color: palette.deep, fontSize: 12, fontWeight: '800', fontVariant: ['tabular-nums'] }}>{current}/{props.members.length} {t('Live', 'Aktif')}</Text>
      </View>
    </View>

    <View style={{ gap: 10 }}>
      {props.members.map(member => {
        const isMe = member.user_id === props.userId;
        const expanded = !isMe && selectedPartner === member.user_id;
        const point = props.positions.find(position => position.user_id === member.user_id);
        const fresh = point && Date.now() - Date.parse(point.updated_at) < 5 * 60_000;
        const speed = point?.speed_kmh ?? 0;
        const movingLabel = fresh && speed >= 15
          ? `${t('Driving', 'Berkendara')} · ${speed} km/h`
          : fresh && speed >= 3
            ? `${t('Moving', 'Bergerak')} · ${speed} km/h`
            : null;
        const stay = fresh ? stayLabel(props.stays[member.user_id]) : null;
        const atPlace = point ? props.places.find(place => distanceMeters(point, place) <= Math.max(place.radius_m, 150)) : undefined;
        const awayMeters = !isMe && ownPoint && point ? distanceMeters(ownPoint, point) : null;
        const etaMin = awayMeters !== null && awayMeters >= 150
          ? Math.max(1, Math.round(awayMeters / ((speed >= 10 ? speed : 30) * 1000 / 60)))
          : null;
        const awayText = awayMeters === null
          ? null
          : `${awayMeters < 1000 ? `${Math.round(awayMeters)} m` : `${(awayMeters / 1000).toFixed(1)} km`} ${t('away', 'jaraknya')}${etaMin ? ` · ~${etaMin}m ETA` : ''}`;
        const battery = point?.battery_pct;
        const charging = Boolean(point?.battery_charging);
        const lowBattery = !charging && typeof battery === 'number' && battery <= 20;

        const statusLine = movingLabel
          ? movingLabel
          : atPlace
            ? `${t('At', 'Di')} ${atPlace.name}${stay ? ` · ${stay}` : ''}`
            : stay || (point ? `${t('Updated', 'Terakhir')} ${formatWhen(point.updated_at)}` : t('Location paused', 'Lokasi dijeda'));

        return <View key={member.user_id} style={[u.card, { padding: 14, borderColor: expanded ? palette.teal : palette.line }]}>
          <Pressable
            accessibilityRole="button"
            onPress={() => isMe ? props.onRouteChange(member.user_id) : setSelectedPartner(cur => cur === member.user_id ? null : member.user_id)}
            style={({ pressed }) => [{ flexDirection: 'row', alignItems: 'center', gap: 12 }, pressed && { opacity: 0.78 }]}
          >
            <Avatar member={member} uri={props.avatars[member.user_id]} size={46} />
            <View style={{ flex: 1, minWidth: 0 }}>
              <Text numberOfLines={1} style={u.rowTitle}>{member.nickname}{isMe ? ` (${t('You', 'Kamu')})` : ''}</Text>
              <Text numberOfLines={1} style={u.detail}>{statusLine}</Text>
            </View>
            <View style={{ alignItems: 'flex-end', gap: 5 }}>
              <View style={{ flexDirection: 'row', alignItems: 'center', gap: 5, backgroundColor: fresh ? '#E3F7F0' : '#F0F4F3', borderRadius: 99, paddingHorizontal: 10, paddingVertical: 4 }}>
                <View style={{ width: 6, height: 6, borderRadius: 3, backgroundColor: fresh ? '#16967E' : '#9EB3AF' }} />
                <Text style={{ color: fresh ? '#127D69' : palette.muted, fontSize: 10, fontWeight: '900' }}>{fresh ? t('Live', 'Aktif') : t('Paused', 'Jeda')}</Text>
              </View>
              {typeof battery === 'number' && <View style={{ flexDirection: 'row', alignItems: 'center', gap: 3 }}>
                <AppIcon name={charging ? 'battery-charging-outline' : lowBattery ? 'battery-dead-outline' : 'battery-half-outline'} size={13} color={charging ? palette.teal : lowBattery ? palette.coral : palette.muted} />
                <Text style={{ color: charging ? palette.teal : lowBattery ? palette.coral : palette.muted, fontSize: 10, fontWeight: '800', fontVariant: ['tabular-nums'] }}>{battery}%</Text>
              </View>}
            </View>
          </Pressable>

          {expanded && <View style={{ marginTop: 13, paddingTop: 12, borderTopWidth: 1, borderColor: palette.line, gap: 10 }}>
            {awayText && <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
              <AppIcon name="compass-outline" size={14} color={palette.teal} />
              <Text style={{ color: palette.muted, fontSize: 12, fontWeight: '700', fontVariant: ['tabular-nums'] }}>{awayText}</Text>
            </View>}
            <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 8 }}>
              {quickPings.map(item => <Pressable key={item.label} accessibilityRole="button" disabled={props.busy} onPress={() => props.onSendPing(item.label)} style={({ pressed }) => [{ flexDirection: 'row', alignItems: 'center', gap: 6, backgroundColor: palette.soft, borderWidth: 1, borderColor: palette.line, borderRadius: 99, paddingHorizontal: 13, paddingVertical: 9 }, (pressed || props.busy) && { opacity: 0.68 }]}>
                <AppIcon name={item.icon} size={15} color={item.color} />
                <Text style={{ color: palette.ink, fontSize: 12, fontWeight: '800' }}>{item.label}</Text>
              </Pressable>)}
            </ScrollView>
            <View style={{ flexDirection: 'row', gap: 8 }}>
              <TextInput
                style={{ flex: 1, minHeight: 40, borderRadius: 12, borderWidth: 1, borderColor: palette.line, backgroundColor: palette.soft, paddingHorizontal: 12, color: palette.ink, fontSize: 13 }}
                placeholder={t('Write a quick note...', 'Ketik kabar singkat...')}
                placeholderTextColor={palette.muted}
                maxLength={100}
                value={customPing}
                onChangeText={setCustomPing}
                returnKeyType="send"
                onSubmitEditing={() => { if (customPing.trim()) { props.onSendPing(customPing.trim()); setCustomPing(''); } }}
              />
              <Pressable accessibilityRole="button" accessibilityLabel={t('Send note', 'Kirim kabar')} disabled={props.busy || !customPing.trim()} onPress={() => { props.onSendPing(customPing.trim()); setCustomPing(''); }} style={({ pressed }) => [{ width: 40, height: 40, borderRadius: 12, backgroundColor: palette.deep, alignItems: 'center', justifyContent: 'center', opacity: props.busy || !customPing.trim() ? 0.45 : pressed ? 0.75 : 1 }]}>
                <AppIcon name="send" size={16} color={palette.white} />
              </Pressable>
            </View>
            <View style={{ flexDirection: 'row', gap: 8 }}>
              <Pressable accessibilityRole="button" onPress={() => props.onRouteChange(member.user_id)} style={({ pressed }) => [{ flex: 1, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 5, backgroundColor: '#E7F5F2', borderRadius: 12, paddingVertical: 10 }, pressed && { opacity: 0.75 }]}>
                <AppIcon name="navigate-outline" size={15} color={palette.deep} />
                <Text style={{ color: palette.deep, fontSize: 12, fontWeight: '900' }}>{t('Route', 'Rute')}</Text>
              </Pressable>
              <Pressable accessibilityRole="button" onPress={() => Linking.openURL('tel:')} style={({ pressed }) => [{ flex: 1, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 5, backgroundColor: '#E7F5F2', borderRadius: 12, paddingVertical: 10 }, pressed && { opacity: 0.75 }]}>
                <AppIcon name="call-outline" size={15} color={palette.deep} />
                <Text style={{ color: palette.deep, fontSize: 12, fontWeight: '900' }}>{t('Call', 'Telepon')}</Text>
              </Pressable>
              {point && <Pressable accessibilityRole="button" onPress={() => Linking.openURL(`https://www.google.com/maps/dir/?api=1&destination=${point.latitude},${point.longitude}`)} style={({ pressed }) => [{ flex: 1, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 5, backgroundColor: palette.deep, borderRadius: 12, paddingVertical: 10 }, pressed && { opacity: 0.78 }]}>
                <AppIcon name="map-outline" size={15} color={palette.white} />
                <Text style={{ color: palette.white, fontSize: 12, fontWeight: '900' }}>{t('Directions', 'Arah')}</Text>
              </Pressable>}
            </View>
          </View>}
        </View>;
      })}
    </View>

    {latestPing && <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10, backgroundColor: '#EBF8F5', borderWidth: 1, borderColor: palette.line, borderRadius: 14, paddingHorizontal: 14, paddingVertical: 10, marginTop: -4 }}>
      <AppIcon name="chatbubble-ellipses-outline" size={16} color={palette.teal} />
      <Text numberOfLines={1} style={[u.detail, { marginTop: 0, flex: 1 }]}>
        <Text style={{ color: palette.ink, fontWeight: '800' }}>{pingMember?.nickname || t('Member', 'Anggota')}: </Text>
        {latestPing.message} · {formatWhen(latestPing.created_at)}
      </Text>
    </View>}

    <Card tone="soft">
      <SettingRow
        icon="navigate-outline"
        title={t('Share my location', 'Berbagi lokasiku')}
        detail={props.sharing ? props.backgroundSharing ? t('Active in background', 'Aktif di latar belakang') : t('Active while app is open', 'Aktif saat aplikasi terbuka') : t('Your location is hidden', 'Lokasimu disembunyikan')}
        value={props.sharing}
        disabled={props.busy}
        onChange={props.onSharingChange}
      />
    </Card>

    <View>
      <SectionTitle title={t('Latest activity', 'Aktivitas terbaru')} />
      <Card>
        {recent ? <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12 }}>
          <IconTile name={recent.kind === 'arrived' ? 'location' : 'exit-outline'} tone={recent.kind === 'arrived' ? 'teal' : 'coral'} />
          <View style={{ flex: 1, minWidth: 0 }}>
            <Text numberOfLines={2} style={u.rowTitle}>{recentMember?.nickname || t('Member', 'Anggota')} {recent.kind === 'arrived' ? t('arrived at', 'tiba di') : t('left', 'pergi dari')} {recentPlace?.name || t('a place', 'tempat')}</Text>
            <Text style={u.detail}>{formatWhen(recent.occurred_at)}</Text>
          </View>
        </View> : <Text style={[u.detail, { marginTop: 0 }]}>{t('No arrivals or departures yet.', 'Belum ada aktivitas tiba atau pergi.')}</Text>}
      </Card>
    </View>
  </View>;
}
