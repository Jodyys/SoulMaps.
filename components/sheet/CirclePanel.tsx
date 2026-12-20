import { useEffect, useState } from 'react';
import { Linking, Pressable, ScrollView, StyleSheet, Text, TextInput, View } from 'react-native';
import type { SheetProps } from './types';
import { Avatar, Card, EmptyState, SectionTitle, formatWhen, palette } from './ui';
import { AppIcon } from '../AppIcon';
import MaterialCommunityIcons from '@expo/vector-icons/MaterialCommunityIcons';
import { stayLabel } from '../../lib/stayDuration';
import { useLanguage } from '../../lib/i18n';
import { useAppDialog } from '../AppDialog';
import { whatsAppUrl } from '../../lib/contactPhone';
import { roadDistanceKm } from '../../lib/roadMatch';

const quickNotes = [
  { icon: 'heart-outline', label: 'Sayang kamu', message: 'Sayang kamu!' },
  { icon: 'alert-outline', label: 'Hati-hati', message: 'Hati-hati ya!' },
  { icon: 'bike-fast', label: 'Aku otw', message: 'Aku otw!' },
  { icon: 'phone-outline', label: 'Telepon aku', message: 'Telepon aku ya!' },
] as const;

function distanceMeters(a: { latitude: number; longitude: number }, b: { latitude: number; longitude: number }) {
  const lat = (a.latitude - b.latitude) * 111_320;
  const lng = (a.longitude - b.longitude) * 111_320 * Math.cos(a.latitude * Math.PI / 180);
  return Math.hypot(lat, lng);
}

const PING_LIMIT = 10;
const PING_COOLDOWN_MS = 60_000;
const PING_COUNT_KEY = 'soulmaps:ping-count';
const PING_COOLDOWN_KEY = 'soulmaps:ping-cooldown';

export function CirclePanel(props: SheetProps) {
  const { t } = useLanguage();
  const showDialog = useAppDialog();
  const [note, setNote] = useState('');
  const [focusedId, setFocusedId] = useState<string | null>(null);
  const [cooldownUntil, setCooldownUntil] = useState(() => Number(localStorage.getItem(PING_COOLDOWN_KEY) || 0));
  const [now, setNow] = useState(() => Date.now());
  const [memberRoadDistances, setMemberRoadDistances] = useState<Record<string, number | null>>({});
  const remainingSec = Math.max(0, Math.ceil((cooldownUntil - now) / 1000));
  const pingLocked = props.busy || remainingSec > 0;

  useEffect(() => {
    if (remainingSec <= 0) return;
    const timer = setInterval(() => setNow(Date.now()), 500);
    return () => clearInterval(timer);
  }, [remainingSec > 0]);
  const own = props.positions.find(point => point.user_id === props.userId);
  useEffect(() => {
    let cancelled = false;
    setMemberRoadDistances({});
    if (!own) return;
    const others = props.positions.filter(point => point.user_id !== props.userId);
    Promise.all(others.map(async point => [point.user_id, await roadDistanceKm([
      { latitude: own.latitude, longitude: own.longitude, recorded_at: own.updated_at },
      { latitude: point.latitude, longitude: point.longitude, recorded_at: point.updated_at },
    ])] as const)).then(results => {
      if (!cancelled) setMemberRoadDistances(Object.fromEntries(results));
    });
    return () => { cancelled = true; };
  }, [props.positions, props.userId]);
  const partner = props.members.find(member => member.user_id === focusedId && member.user_id !== props.userId)
    || props.members.find(member => member.user_id !== props.userId);
  const others = props.members
    .filter(member => member.user_id !== partner?.user_id)
    .sort((a, b) => Number(a.user_id === props.userId) - Number(b.user_id === props.userId));
  const recentPing = props.pings[0];
  const recentEvent = props.events[0];
  const pingMember = props.members.find(member => member.user_id === recentPing?.user_id);
  const eventMember = props.members.find(member => member.user_id === recentEvent?.user_id);
  const eventPlace = props.places.find(place => place.id === recentEvent?.place_id);

  function alert(title: string, message: string) {
    showDialog({ title, message, tone: 'info' });
  }
  function sendPingLimited(message: string) {
    if (pingLocked) return;
    const nextCount = Number(localStorage.getItem(PING_COUNT_KEY) || 0) + 1;
    if (nextCount >= PING_LIMIT) {
      const until = Date.now() + PING_COOLDOWN_MS;
      localStorage.setItem(PING_COUNT_KEY, '0');
      localStorage.setItem(PING_COOLDOWN_KEY, String(until));
      setCooldownUntil(until);
      setNow(Date.now());
    } else {
      localStorage.setItem(PING_COUNT_KEY, String(nextCount));
    }
    props.onSendPing(message);
  }
  function sendNote() {
    const message = note.trim();
    if (!message || pingLocked) return;
    sendPingLimited(message);
    setNote('');
  }
  function contact(memberId: string, kind: 'route' | 'whatsapp') {
    const member = props.members.find(person => person.user_id === memberId);
    const point = props.positions.find(position => position.user_id === memberId);
    const phone = props.phones[memberId];
    if (kind === 'route' && !point) return alert('Lokasi belum tersedia', (member?.nickname || 'Anggota') + ' belum membagikan lokasi.');
    if (kind !== 'route' && !phone) return alert('Nomor belum ada', 'Minta ' + (member?.nickname || 'anggota') + ' mengisi nomor di profil.');
    const freshOwn = own && Date.now() - Date.parse(own.updated_at) < 10 * 60_000 ? own : null;
    const url = kind === 'route'
      ? `https://www.google.com/maps/dir/?api=1${freshOwn ? `&origin=${freshOwn.latitude},${freshOwn.longitude}` : ''}&destination=${point!.latitude},${point!.longitude}&travelmode=driving`
      : whatsAppUrl(phone!);
    Linking.openURL(url).catch(() => alert('Aplikasi tidak terbuka', 'Periksa aplikasi tujuan di ponselmu.'));
  }

  function memberMeta(memberId: string, isMe: boolean) {
    const point = props.positions.find(position => position.user_id === memberId);
    const fresh = Boolean(point && Date.now() - Date.parse(point.updated_at) < 5 * 60_000);
    const place = point && props.places.find(saved => distanceMeters(saved, point) <= Math.max(saved.radius_m, 150));
    const stay = stayLabel(props.stays[memberId]);
    const speed = point?.speed_kmh ?? props.journeys[memberId]?.speedKmh ?? 0;
    const status = !point ? t('Location paused', 'Lokasi dijeda')
      : !fresh ? `${t('Last updated', 'Terakhir diperbarui')} ${formatWhen(point.updated_at)}`
      : fresh && speed >= 15 ? `${t('Driving', 'Berkendara')} · ${speed} km/h`
      : fresh && speed >= 3 ? `${t('Moving', 'Bergerak')} · ${speed} km/h`
      : place ? `${place.name}${stay ? ' · ' + stay : ''}`
      : stay || formatWhen(point.updated_at);
    const distance = !isMe && own && point ? distanceMeters(own, point) : null;
    const roadDistance = memberRoadDistances[memberId];
    const shownDistance = typeof roadDistance === 'number' ? roadDistance * 1000 : distance;
    const distanceLabel = shownDistance === null ? null : shownDistance < 1000 ? `${Math.round(shownDistance)} m` : `${(shownDistance / 1000).toFixed(1)} km`;
    const distanceSource = typeof roadDistance === 'number' ? t('by road', 'via jalan') : t('straight line', 'garis lurus');
    const lowBattery = fresh && typeof point?.battery_pct === 'number' && !point.battery_charging && point.battery_pct <= 20;
    return { point, fresh, speed, status, distanceLabel, distanceSource, lowBattery };
  }

  const partnerMeta = partner ? memberMeta(partner.user_id, false) : null;

  return <View style={{ gap: 26, paddingBottom: 10 }}>
    <View style={{ gap: 14 }}>
      <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingHorizontal: 2 }}>
        <Text style={{ color: palette.ink, fontSize: 22, fontWeight: '700', letterSpacing: -0.5 }}>{t('Circle', 'Grup')}</Text>
        <Text style={{ color: palette.muted, fontSize: 13 }}>{props.members.length} {t('members', 'anggota')}</Text>
      </View>

      {partner && partnerMeta ? (
        <View style={{ borderWidth: 1, borderColor: palette.line, borderRadius: 18, overflow: 'hidden', backgroundColor: palette.white }}>
          <Pressable
            accessibilityRole="button"
            onPress={() => props.onMemberSelect(partner.user_id)}
            style={({ pressed }) => [{ flexDirection: 'row', alignItems: 'center', gap: 14, paddingHorizontal: 16, paddingTop: 16, paddingBottom: 12, backgroundColor: pressed ? palette.soft : palette.white }]}
          >
            <View>
              <Avatar member={partner} uri={props.avatars[partner.user_id]} size={56} ring={partnerMeta.fresh ? palette.tealBright : undefined} />
              <View style={{ position: 'absolute', right: 0, bottom: 0, width: 14, height: 14, borderRadius: 7, backgroundColor: partnerMeta.fresh ? palette.live : palette.offline, borderWidth: 2.5, borderColor: palette.white }} />
            </View>
            <View style={{ flex: 1, minWidth: 0 }}>
              <Text numberOfLines={1} style={{ color: palette.ink, fontSize: 20, fontWeight: '800', letterSpacing: -0.5 }}>{partner.nickname}</Text>
              <Text numberOfLines={1} style={{ color: partnerMeta.fresh && partnerMeta.speed >= 3 ? palette.teal : palette.secondary, fontSize: 13.5, fontWeight: '500', marginTop: 2 }}>{partnerMeta.status}</Text>
            </View>
          </Pressable>

          {(partnerMeta.distanceLabel || typeof partnerMeta.point?.battery_pct === 'number') && <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12, paddingHorizontal: 16, paddingBottom: 14 }}>
            {partnerMeta.distanceLabel && <View style={{ flexDirection: 'row', alignItems: 'baseline', gap: 5 }}><Text style={{ color: palette.ink, fontSize: 15, fontWeight: '700', fontVariant: ['tabular-nums'] }}>{partnerMeta.distanceLabel}</Text><Text style={{ color: palette.muted, fontSize: 11 }}>{partnerMeta.distanceSource}</Text></View>}
            {typeof partnerMeta.point?.battery_pct === 'number' && <Text style={{ color: partnerMeta.lowBattery ? palette.coral : palette.muted, fontSize: 11.5, fontWeight: '600', fontVariant: ['tabular-nums'] }}>{partnerMeta.point.battery_pct}% {t('battery', 'baterai')}</Text>}
          </View>}

          <View style={{ flexDirection: 'row', borderTopWidth: StyleSheet.hairlineWidth, borderColor: palette.line }}>
            {([
              { kind: 'route', icon: 'navigate', label: t('Directions', 'Arah') },
              { kind: 'whatsapp', icon: 'logo-whatsapp', label: 'WhatsApp' },
            ] as const).map(action => <Pressable
              key={action.kind}
              accessibilityRole="button"
              onPress={() => contact(partner.user_id, action.kind)}
              style={({ pressed }) => [{ flex: 1, minHeight: 50, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 7, backgroundColor: pressed ? palette.soft : palette.white, borderLeftWidth: action.kind === 'whatsapp' ? StyleSheet.hairlineWidth : 0, borderLeftColor: palette.line }]}
            >
              <AppIcon name={action.icon} size={17} color={palette.teal} />
              <Text style={{ color: palette.ink, fontSize: 13, fontWeight: '600' }}>{action.label}</Text>
            </Pressable>)}
          </View>
        </View>
      ) : (
        <Card>
          <EmptyState
            icon="people-outline"
            title={t('Just you for now', 'Baru kamu di grup ini')}
            detail={t('Share your invite code so your partner appears here live.', 'Bagikan kode undangan agar pasanganmu muncul langsung di sini.')}
            actionLabel={t('View Invite Code', 'Lihat Kode Undangan')}
            onAction={() => alert(t('Invite to circle', 'Undang anggota'), t('Share code ', 'Bagikan kode ') + props.group.invite_code)}
          />
        </Card>
      )}

      {others.length > 0 && <View style={{ marginTop: 4 }}><SectionTitle title={t('Other members', 'Anggota lain')} /><Card flush>
        {others.map((member, index) => {
          const isMe = member.user_id === props.userId;
          const meta = memberMeta(member.user_id, isMe);
          const selected = focusedId === member.user_id;
          return <View key={member.user_id}>
            {index > 0 && <View style={{ height: 1, backgroundColor: palette.line, marginLeft: 66 }} />}
            <Pressable
              accessibilityRole="button"
              onPress={() => { props.onMemberSelect(member.user_id); if (!isMe) setFocusedId(selected ? null : member.user_id); }}
              style={({ pressed }) => [{ minHeight: 62, flexDirection: 'row', alignItems: 'center', gap: 12, paddingHorizontal: 14, paddingVertical: 10, backgroundColor: pressed ? palette.soft : palette.white }]}
            >
              <View>
                <Avatar member={member} uri={props.avatars[member.user_id]} size={40} />
                <View style={{ position: 'absolute', right: -1, bottom: -1, width: 11, height: 11, borderRadius: 6, backgroundColor: meta.fresh ? palette.live : palette.offline, borderWidth: 2, borderColor: palette.white }} />
              </View>
              <View style={{ flex: 1, minWidth: 0 }}>
                <Text numberOfLines={1} style={{ color: palette.ink, fontSize: 15, fontWeight: '600', letterSpacing: -0.2 }}>
                  {member.nickname}{isMe ? ` (${t('You', 'Kamu')})` : ''}
                </Text>
                <Text numberOfLines={1} style={{ color: meta.fresh && meta.speed >= 3 ? palette.teal : palette.muted, fontSize: 12.5, marginTop: 1 }}>
                  {meta.status}
                </Text>
              </View>
              <View style={{ alignItems: 'flex-end', gap: 2 }}>
                {meta.distanceLabel && <Text style={{ color: palette.ink, fontSize: 13.5, fontWeight: '600', fontVariant: ['tabular-nums'] }}>{meta.distanceLabel} <Text style={{ color: palette.muted, fontSize: 10, fontWeight: '400' }}>· {meta.distanceSource}</Text></Text>}
                {typeof meta.point?.battery_pct === 'number' && <Text style={{ color: meta.lowBattery ? palette.coral : palette.muted, fontSize: 12, fontWeight: '600', fontVariant: ['tabular-nums'] }}>{meta.point.battery_pct}%</Text>}
              </View>
            </Pressable>
          </View>;
        })}
      </Card></View>}
    </View>

    <View style={{ gap: 10 }}>
      <View style={{ flexDirection: 'row', alignItems: 'baseline', justifyContent: 'space-between', paddingHorizontal: 2 }}>
        <Text style={{ color: palette.ink, fontSize: 16, fontWeight: '700', letterSpacing: -0.2 }}>
          {remainingSec > 0 ? t(`Wait ${remainingSec}s`, `Tunggu ${remainingSec}d`) : t('Quick Note', 'Kirim Kabar')}
        </Text>
      </View>

      <ScrollView horizontal showsHorizontalScrollIndicator={false} style={{ marginHorizontal: -16 }} contentContainerStyle={{ paddingHorizontal: 16, gap: 8 }}>
        {quickNotes.map(item => <Pressable
          key={item.label}
          accessibilityRole="button"
          disabled={pingLocked}
          onPress={() => sendPingLimited(item.message)}
          style={({ pressed }) => [{
            minHeight: 42, flexDirection: 'row', alignItems: 'center', gap: 8,
            paddingHorizontal: 12, borderRadius: 8,
            backgroundColor: pressed ? palette.soft : palette.white,
            borderWidth: 1, borderColor: palette.line,
            transform: [{ scale: pressed ? 0.96 : 1 }],
            opacity: pingLocked ? 0.45 : 1,
          }]}
        >
          <MaterialCommunityIcons name={item.icon} size={17} color={palette.ink} />
          <Text style={{ color: palette.ink, fontSize: 13, fontWeight: '600' }}>{item.label}</Text>
        </Pressable>)}
      </ScrollView>

      <View style={{ flexDirection: 'row', alignItems: 'center', backgroundColor: palette.white, borderWidth: 1, borderColor: palette.line, borderRadius: 12, paddingLeft: 14, paddingRight: 6, minHeight: 48 }}>
        <TextInput
          accessibilityLabel={t('Write a short message', 'Tulis pesan singkat')}
          value={note}
          onChangeText={setNote}
          onSubmitEditing={sendNote}
          returnKeyType="send"
          maxLength={100}
          placeholder={t('Send a quick note...', 'Tulis kabar singkat...')}
          placeholderTextColor={palette.muted}
          style={{ flex: 1, color: palette.ink, fontSize: 15, paddingVertical: 10 }}
        />
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={t('Send note', 'Kirim kabar')}
          disabled={!note.trim() || pingLocked}
          onPress={sendNote}
          style={({ pressed }) => [{
            width: 36, height: 36, borderRadius: 10,
            backgroundColor: note.trim() && !pingLocked ? palette.teal : palette.soft,
            alignItems: 'center', justifyContent: 'center',
            opacity: pressed ? 0.8 : 1,
          }]}
        >
          <AppIcon name="arrow-up" size={18} color={note.trim() && !pingLocked ? palette.pureWhite : palette.muted} />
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
              <Text style={{ fontWeight: '700' }}>{pingMember?.nickname || t('Member', 'Anggota')}</Text> {recentPing.message}
            </Text>
            <Text style={{ color: palette.muted, fontSize: 12, marginTop: 2, fontVariant: ['tabular-nums'] }}>{formatWhen(recentPing.created_at)}</Text>
            {recentPing.message.startsWith('SOS:') && typeof recentPing.latitude === 'number' && typeof recentPing.longitude === 'number' && <Pressable accessibilityRole="link" onPress={() => Linking.openURL('https://www.google.com/maps/search/?api=1&query=' + recentPing.latitude + ',' + recentPing.longitude)} style={{ alignSelf: 'flex-start', paddingTop: 6 }}>
              <Text style={{ color: palette.coral, fontSize: 13, fontWeight: '700' }}>{t('Open SOS Location', 'Buka Lokasi SOS')}</Text>
            </Pressable>}
          </View>
        </View>}
        {recentEvent && <>
          {recentPing && <View style={{ height: 1, backgroundColor: palette.line, marginLeft: 62 }} />}
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12, paddingHorizontal: 14, paddingVertical: 12 }}>
            <Avatar member={eventMember || { user_id: '', nickname: '?' }} uri={eventMember ? props.avatars[eventMember.user_id] : undefined} size={36} />
            <View style={{ flex: 1, minWidth: 0 }}>
              <Text numberOfLines={2} style={{ color: palette.ink, fontSize: 14 }}>
                <Text style={{ fontWeight: '700' }}>{eventMember?.nickname || t('Member', 'Anggota')}</Text> {recentEvent.kind === 'arrived' ? t('arrived at', 'tiba di') : t('left', 'pergi dari')} {eventPlace?.name || t('a place', 'tempat')}
              </Text>
              <Text style={{ color: palette.muted, fontSize: 12, marginTop: 2, fontVariant: ['tabular-nums'] }}>{formatWhen(recentEvent.occurred_at)}</Text>
            </View>
          </View>
        </>}
      </Card>
    </View>}
  </View>;
}
