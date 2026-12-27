import { useEffect, useRef, useState } from 'react';
import { Animated, Linking, Modal, PanResponder, Pressable, Share, StyleSheet, Text, TextInput, Vibration, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import type { SheetProps } from './types';
import { Avatar, Card, EmptyState, formatWhen, palette } from './ui';
import { PetsSection } from './PetsSection';
import { GamesSection } from './GamesSection';
import { isRamadhanTabVisible, RamadhanSection } from './RamadhanSection';
import { AvatarSparks, DoodleActionButton, DoodleIcon, type DoodleName } from './DoodleIcons';
import { BatteryChargeIcon, BouncingDots, FadeSlideIn, SkeletonShimmer } from '../MotionPrimitives';
import { AppIcon, type IconName } from '../AppIcon';
import { SoulMascotBanner } from '../SoulMascot';
import { NewYearBanner } from '../NewYearBanner';
import { stayLabel } from '../../lib/stayDuration';
import { isPositionFresh } from '../../lib/tracking';
import { friendlyPingText } from '../../lib/activityText';
import { useLanguage } from '../../lib/i18n';
import { useAppDialog } from '../AppDialog';
import { whatsAppUrl } from '../../lib/contactPhone';
import { roadDistanceKm } from '../../lib/roadMatch';
import { supabase } from '../../lib/supabase';
import { fetchWeather, type WeatherInfo } from '../../lib/weather';
import { recordPhoneDrivingUse } from '../../lib/drivingReport';

const STATUS_DOODLES: { icon: DoodleName; label: string }[] = [
  { icon: 'work', label: 'Lagi kerja' },
  { icon: 'road', label: 'Di jalan' },
  { icon: 'rest', label: 'Istirahat' },
  { icon: 'busy', label: 'Sibuk' },
];

const QUICK_DOODLES: { icon: DoodleName; label: string; message: string; idle?: boolean }[] = [
  { icon: 'safe', label: 'Aku aman', message: 'CHECKIN: Aku aman bub' },
  { icon: 'love', label: 'Sayang\nkamu', message: 'Sayang kamu!', idle: true },
  { icon: 'careful', label: 'Hati-hati', message: 'Hati-hati ya!' },
  { icon: 'otw', label: 'Aku otw', message: 'Aku otw!', idle: true },
  { icon: 'call', label: 'Telepon', message: 'Telepon aku ya!' },
];

function formatClock24(iso: string) {
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return '';
  return `${String(date.getHours()).padStart(2, '0')}:${String(date.getMinutes()).padStart(2, '0')}`;
}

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
  const { t, lang } = useLanguage();
  const showDialog = useAppDialog();
  const [note, setNote] = useState('');
  const [tripPickerOpen, setTripPickerOpen] = useState(false);
  const [reminderPickerOpen, setReminderPickerOpen] = useState(false);
  const [reminderMinutes, setReminderMinutes] = useState(30);
  const [reminderPlaceId, setReminderPlaceId] = useState<string | null>(null);
  const [pendingReminder, setPendingReminder] = useState<{ id: string; place_id: string; due_at: string } | null>(null);
  const [focusedId, setFocusedId] = useState<string | null>(null);
  const [cooldownUntil, setCooldownUntil] = useState(() => Number(localStorage.getItem(PING_COOLDOWN_KEY) || 0));
  const [section, setSection] = useState<'members' | 'kabar' | 'pets' | 'games' | 'ramadhan'>('members');
  const [activityOpen, setActivityOpen] = useState(false);
  const [shareSheetOpen, setShareSheetOpen] = useState(false);
  const [showAllFeed, setShowAllFeed] = useState(false);
  const [pinnedNote, setPinnedNote] = useState<string>(() => localStorage.getItem('soulmaps:pinned-note:' + props.group.id) || '');
  const [editingPin, setEditingPin] = useState(false);
  const [pinDraft, setPinDraft] = useState('');
  useEffect(() => {
    setPinnedNote(localStorage.getItem('soulmaps:pinned-note:' + props.group.id) || '');
    setEditingPin(false);
  }, [props.group.id]);
  const [tabBarWidth, setTabBarWidth] = useState(0);
  const [dismissedFeed, setDismissedFeed] = useState<string[]>([]);
  const feedDismiss = useRef(new Map<string, Animated.Value>()).current;
  const feedPan = (key: string) => PanResponder.create({
    onStartShouldSetPanResponder: () => false,
    onMoveShouldSetPanResponder: (_, gesture) => Math.abs(gesture.dx) > 12 && Math.abs(gesture.dx) > Math.abs(gesture.dy) * 1.25,
    onPanResponderMove: (_, gesture) => { feedDismiss.get(key)?.setValue(gesture.dx); },
    onPanResponderRelease: (_, gesture) => {
      const value = feedDismiss.get(key);
      if (!value) return;
      if (Math.abs(gesture.dx) > 84 || Math.abs(gesture.vx) > 0.8) {
        Animated.timing(value, { toValue: gesture.dx < 0 ? -360 : 360, duration: 150, useNativeDriver: true }).start(() => setDismissedFeed(items => [...items, key]));
      } else Animated.spring(value, { toValue: 0, useNativeDriver: true, speed: 22, bounciness: 5 }).start();
    },
  });
  const tabSlide = useRef(new Animated.Value(0)).current;
  const insets = useSafeAreaInsets();
  const [now, setNow] = useState(() => Date.now());
  useEffect(() => { const timer = setInterval(() => setNow(Date.now()), 60_000); return () => clearInterval(timer); }, []);
  const [memberRoadDistances, setMemberRoadDistances] = useState<Record<string, number | null>>({});
  const [tripDistanceKm, setTripDistanceKm] = useState<number | null>(null);
  const [partnerWeather, setPartnerWeather] = useState<WeatherInfo | null>(null);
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
  useEffect(() => {
    let active = true;
    supabase.from('arrival_reminders').select('id,place_id,due_at').eq('group_id', props.group.id)
      .eq('owner_id', props.userId).is('fired_at', null).is('cancelled_at', null)
      .order('due_at', { ascending: true }).limit(1).maybeSingle().then(({ data }) => { if (active) setPendingReminder(data); });
    return () => { active = false; };
  }, [props.group.id, props.userId]);
  async function saveReminder() {
    if (!partner || !reminderPlaceId) return;
    const { data, error } = await supabase.from('arrival_reminders').insert({
      group_id: props.group.id, owner_id: props.userId, target_user_id: partner.user_id,
      place_id: reminderPlaceId, due_at: new Date(Date.now() + reminderMinutes * 60_000).toISOString(),
    }).select('id,place_id,due_at').single();
    if (error) return alert('Pengingat belum aktif', error.message);
    setPendingReminder(data);
    setReminderPickerOpen(false);
  }
  async function cancelReminder() {
    if (!pendingReminder) return;
    const { error } = await supabase.from('arrival_reminders').update({ cancelled_at: new Date().toISOString() }).eq('id', pendingReminder.id);
    if (error) return alert('Pengingat belum dibatalkan', error.message);
    setPendingReminder(null);
  }
  const others = props.members
    .filter(member => member.user_id !== partner?.user_id)
    .sort((a, b) => Number(a.user_id === props.userId) - Number(b.user_id === props.userId));
  const recentPing = props.pings[0];
  const recentEvent = props.events[0];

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
    const fresh = isMe ? props.sharing : Boolean(point);
    const place = point && props.places.find(saved => distanceMeters(saved, point) <= Math.max(saved.radius_m, 150));
    const stay = stayLabel(props.stays[memberId], now, lang);
    const speed = point?.speed_kmh ?? props.journeys[memberId]?.speedKmh ?? 0;
    const status = !point ? t('Location paused', 'Lokasi dijeda')
      : !fresh ? `${t('Last updated', 'Terakhir diperbarui')} ${formatWhen(point.updated_at)}`
      : fresh && speed >= 15 ? `${t('Driving', 'Berkendara')} · ${speed} km/h`
      : fresh && speed >= 3 ? `${t('Moving', 'Bergerak')} · ${speed} km/h`
      : place ? `${place.name}${stay ? '\n' + stay : ''}`
      : stay || formatWhen(point.updated_at);
    const distance = !isMe && own && point ? distanceMeters(own, point) : null;
    const roadDistance = memberRoadDistances[memberId];
    const shownDistance = typeof roadDistance === 'number' ? roadDistance * 1000 : distance;
    const distanceLabel = shownDistance === null ? null : shownDistance < 1000 ? `${Math.round(shownDistance)} m` : `${(shownDistance / 1000).toFixed(1)} km`;
    const distanceSource = typeof roadDistance === 'number' ? t('by road', 'via jalan') : t('straight line', 'garis lurus');
    const lowBattery = fresh && typeof point?.battery_pct === 'number' && !point.battery_charging && point.battery_pct <= 20;
    const together = fresh && shownDistance !== null && shownDistance < 50;
    return { point, fresh, speed, status, distanceLabel, distanceSource, lowBattery, together };
  }

  const partnerMeta = partner ? memberMeta(partner.user_id, false) : null;
  const ownTripStart = props.pings.find(ping => ping.user_id === props.userId && ping.message.startsWith('TRIP_START:'));
  const ownTripPlaceId = ownTripStart?.message.slice('TRIP_START:'.length);
  const ownTripFinished = ownTripStart && props.pings.some(ping => ping.user_id === props.userId && ping.id > ownTripStart.id && (
    ping.message === `TRIP_ARRIVED:${ownTripPlaceId}` || ping.message === `TRIP_CANCEL:${ownTripPlaceId}`
  ));
  const activeTripPlace = !ownTripFinished ? props.places.find(place => place.id === ownTripPlaceId) : undefined;
  const checkInRequest = props.pings.find(ping => ping.user_id !== props.userId && ping.message.startsWith('CHECKIN_REQUEST:'));
  const checkInAnswered = checkInRequest && props.pings.some(ping => ping.id > checkInRequest.id && ping.user_id === props.userId && ping.message.startsWith('CHECKIN:'));
  const partnerTripStart = partner && props.pings.find(ping => ping.user_id === partner.user_id && ping.message.startsWith('TRIP_START:'));
  const partnerTripPlaceId = partnerTripStart?.message.slice('TRIP_START:'.length);
  const partnerTripFinished = partnerTripStart && props.pings.some(ping => ping.user_id === partner?.user_id && ping.id > partnerTripStart.id && (
    ping.message === `TRIP_ARRIVED:${partnerTripPlaceId}` || ping.message === `TRIP_CANCEL:${partnerTripPlaceId}`
  ));
  const partnerTripPlace = !partnerTripFinished ? props.places.find(place => place.id === partnerTripPlaceId) : undefined;
  const partnerStatusPing = partner ? props.pings.find(ping => ping.user_id === partner.user_id && ping.message.startsWith('STATUS:') && now - Date.parse(ping.created_at) < 8 * 3600_000) : null;
  const partnerStatusText = partnerStatusPing ? partnerStatusPing.message.slice('STATUS:'.length).trim() : null;
  const meMember = props.members.find(member => member.user_id === props.userId);
  const partnerPoint = partnerMeta?.point;

  useEffect(() => {
    if (!partnerPoint) { setPartnerWeather(null); return; }
    let alive = true;
    fetchWeather(partnerPoint.latitude, partnerPoint.longitude).then(info => { if (alive) setPartnerWeather(info); });
    return () => { alive = false; };
  }, [partnerPoint?.latitude, partnerPoint?.longitude]);

  useEffect(() => {
    if (own && typeof own.speed_kmh === 'number' && own.speed_kmh >= 25) {
      recordPhoneDrivingUse();
    }
  }, [own?.speed_kmh, own?.updated_at]);
  useEffect(() => {
    let alive = true;
    setTripDistanceKm(null);
    const point = partner && props.positions.find(position => position.user_id === partner.user_id);
    if (!point || !partnerTripPlace) return;
    roadDistanceKm([
      { latitude: point.latitude, longitude: point.longitude, recorded_at: point.updated_at },
      { latitude: partnerTripPlace.latitude, longitude: partnerTripPlace.longitude, recorded_at: point.updated_at },
    ]).then(km => { if (alive) setTripDistanceKm(km); });
    return () => { alive = false; };
  }, [partner?.user_id, partnerTripPlace?.id, props.positions]);
  const tripEtaMinutes = tripDistanceKm === null ? null : Math.max(1, Math.round(tripDistanceKm / Math.max(partnerMeta?.speed || 25, 15) * 60));
  const todayKey = new Date().toDateString();
  const todayEvents = props.events.filter(event => new Date(event.occurred_at).toDateString() === todayKey);
  const todayPlaces = new Set(todayEvents.map(event => event.place_id));

  return <View style={{ gap: 18, paddingBottom: 12 }}>
    <View style={{ gap: 12 }}>
      <View style={{ flexDirection: 'row', alignItems: 'baseline', justifyContent: 'space-between', paddingHorizontal: 2 }}>
        <Text numberOfLines={1} style={{ color: palette.ink, fontSize: 24, fontWeight: '800', letterSpacing: -0.6 }}>{props.group.name}</Text>
        <Text style={{ color: palette.muted, fontSize: 13, fontWeight: '500' }}>{props.members.length} {t('members', 'anggota')}</Text>
      </View>

      <View
        onLayout={e => setTabBarWidth(e.nativeEvent.layout.width)}
        style={{ flexDirection: 'row', borderBottomWidth: 1, borderColor: palette.line, position: 'relative' }}
      >
        {(() => {
          const tabItems = [
            { key: 'members' as const, icon: 'people-outline' as IconName, activeIcon: 'people' as IconName, tint: '#E6F4F1', color: '#0E7A69', label: 'Members' },
            { key: 'kabar' as const, icon: 'chatbubble-ellipses-outline' as IconName, activeIcon: 'chatbubble-ellipses' as IconName, tint: '#FCEEEB', color: '#D95A47', label: 'Check-in' },
            { key: 'pets' as const, icon: 'paw-outline' as IconName, activeIcon: 'paw' as IconName, tint: '#FDF4E3', color: '#C98A2E', label: 'Pets' },
            { key: 'games' as const, icon: 'game-controller-outline' as IconName, activeIcon: 'game-controller' as IconName, tint: '#EEF0FD', color: '#5B63D3', label: 'Games' },
            ...(isRamadhanTabVisible(now) ? [{ key: 'ramadhan' as const, icon: 'moon-outline' as IconName, activeIcon: 'moon' as IconName, tint: '#E8F5F0', color: '#0E5A4F', label: 'Ramadhan' }] : []),
          ];
          const count = tabItems.length;
          return <>
            {tabItems.map((item, index) => {
              const active = section === item.key;
              return <Pressable
                key={item.key}
                accessibilityRole="tab"
                accessibilityState={{ selected: active }}
                onPress={() => {
                  setSection(item.key);
                  Animated.spring(tabSlide, { toValue: index, useNativeDriver: true, speed: 22, bounciness: 6 }).start();
                }}
                style={({ pressed }) => [{
                  flex: 1, minHeight: 52, flexDirection: 'column', alignItems: 'center', justifyContent: 'center', gap: 4,
                  paddingVertical: 6,
                  opacity: pressed ? 0.72 : 1,
                }]}
              >
                <View style={{
                  width: 30, height: 30, borderRadius: 11,
                  backgroundColor: active ? item.color : item.tint,
                  alignItems: 'center', justifyContent: 'center',
                }}>
                  <AppIcon name={active ? item.activeIcon : item.icon} size={16} color={active ? '#FFFFFF' : item.color} />
                </View>
                <Text numberOfLines={1} style={{ color: active ? item.color : palette.secondary, fontSize: 10.5, fontWeight: active ? '800' : '600', letterSpacing: -0.1 }}>{item.label}</Text>
              </Pressable>;
            })}
            {tabBarWidth > 0 && (
              <Animated.View
                pointerEvents="none"
                style={{
                  position: 'absolute',
                  bottom: -1,
                  left: 0,
                  width: tabBarWidth / count,
                  height: 2.5,
                  borderRadius: 2,
                  backgroundColor: palette.teal,
                  transform: [{
                    translateX: tabSlide.interpolate({
                      inputRange: tabItems.map((_, i) => i),
                      outputRange: tabItems.map((_, i) => (tabBarWidth / count) * i),
                    }),
                  }],
                }}
              />
            )}
          </>;
        })()}
      </View>
    </View>

    {props.refreshing && props.members.length === 0 && <View style={{ gap: 12 }}><SkeletonShimmer height={34} radius={12} /><SkeletonShimmer height={72} radius={16} /><SkeletonShimmer height={72} radius={16} /></View>}
    {section === 'kabar' && <FadeSlideIn style={{ gap: 16 }}>
      {checkInRequest && !checkInAnswered ? (
        <SoulMascotBanner
          title={t('Your circle asked for a check-in', 'Pasangan minta kabar darimu')}
          subtitle={formatWhen(checkInRequest.created_at)}
          mood="checkin"
          tone="mint"
        />
      ) : (
        <SoulMascotBanner
          title={t('Quick check-in', 'Kabar cepat buat pasangan')}
          subtitle={t('Tap a reaction below to let them know you are safe', 'Ketuk status di bawah biar pasangan tenang')}
          mood="checkin"
          tone="mint"
        />
      )}

      {partner && (
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12, paddingHorizontal: 14, paddingVertical: 14, borderRadius: 18, backgroundColor: palette.mint }}>
          <View style={{ position: 'relative' }}>
            <Avatar member={partner} uri={props.avatars[partner.user_id]} size={48} />
            <AvatarSparks />
          </View>
          <View style={{ flex: 1, minWidth: 0 }}>
            <Text numberOfLines={1} style={{ color: palette.ink, fontSize: 16, fontWeight: '800', letterSpacing: -0.3 }}>{partner.nickname}</Text>
            <Text numberOfLines={1} style={{ color: palette.secondary, fontSize: 13, marginTop: 2 }}>
              {partnerStatusText || (activeTripPlace ? `Menuju ${activeTripPlace.name}` : 'Belum ada status')}
            </Text>
          </View>
          <Pressable
            accessibilityRole="button"
            disabled={pingLocked}
            onPress={() => sendPingLimited('CHECKIN_REQUEST: Kamu lagi dimana bub!')}
            style={({ pressed }) => [{
              flexDirection: 'row', alignItems: 'center', gap: 6,
              paddingHorizontal: 13, paddingVertical: 9, borderRadius: 999,
              backgroundColor: pressed ? '#DCF1EB' : 'rgba(255,255,255,0.65)',
              borderWidth: 1.5, borderColor: palette.teal,
              opacity: pingLocked ? 0.45 : 1,
            }]}
          >
            <DoodleIcon name="chat" size={16} />
            <Text style={{ color: palette.teal, fontSize: 13, fontWeight: '700' }}>Tanya kabar</Text>
          </Pressable>
        </View>
      )}

      {editingPin ? (
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8, paddingHorizontal: 12, paddingVertical: 8, borderRadius: 14, backgroundColor: palette.soft }}>
          <TextInput
            value={pinDraft}
            onChangeText={setPinDraft}
            placeholder="Catatan tersemat (misal: Beli pasir Ciku)"
            placeholderTextColor={palette.muted}
            maxLength={80}
            style={{ flex: 1, color: palette.ink, fontSize: 13.5, paddingVertical: 4 }}
          />
          <Pressable
            accessibilityRole="button"
            onPress={() => {
              const cleaned = pinDraft.trim();
              setPinnedNote(cleaned);
              if (cleaned) localStorage.setItem('soulmaps:pinned-note:' + props.group.id, cleaned);
              else localStorage.removeItem('soulmaps:pinned-note:' + props.group.id);
              setEditingPin(false);
            }}
            style={{ paddingHorizontal: 10, paddingVertical: 6, borderRadius: 8, backgroundColor: palette.teal }}
          >
            <Text style={{ color: palette.pureWhite, fontSize: 12, fontWeight: '700' }}>Simpan</Text>
          </Pressable>
        </View>
      ) : pinnedNote ? (
        <Pressable
          accessibilityRole="button"
          onPress={() => { setPinDraft(pinnedNote); setEditingPin(true); }}
          style={{ flexDirection: 'row', alignItems: 'center', gap: 8, paddingHorizontal: 12, paddingVertical: 9, borderRadius: 12, backgroundColor: '#FEF6E6' }}
        >
          <AppIcon name="bookmark-outline" size={15} color="#B47B14" />
          <Text numberOfLines={1} style={{ flex: 1, color: palette.ink, fontSize: 13, fontWeight: '600' }}>{pinnedNote}</Text>
          <Pressable
            accessibilityRole="button"
            hitSlop={8}
            onPress={() => { setPinnedNote(''); localStorage.removeItem('soulmaps:pinned-note:' + props.group.id); }}
          >
            <AppIcon name="close" size={15} color={palette.muted} />
          </Pressable>
        </Pressable>
      ) : (
        <Pressable
          accessibilityRole="button"
          onPress={() => { setPinDraft(''); setEditingPin(true); }}
          style={{ flexDirection: 'row', alignItems: 'center', gap: 6, alignSelf: 'flex-start', paddingHorizontal: 2 }}
        >
          <AppIcon name="bookmark-outline" size={14} color={palette.muted} />
          <Text style={{ color: palette.muted, fontSize: 12.5, fontWeight: '600' }}>Sematkan catatan harian</Text>
        </Pressable>
      )}

      <View style={{ gap: 6 }}>
        <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingHorizontal: 2 }}>
          <Text style={{ color: palette.ink, fontSize: 16, fontWeight: '800', letterSpacing: -0.3 }}>Kabar hari ini</Text>
          {(props.pings.length > 1 || props.events.length > 1) && (
            <Pressable accessibilityRole="button" onPress={() => setShowAllFeed(!showAllFeed)} hitSlop={8} style={{ flexDirection: 'row', alignItems: 'center', gap: 2 }}>
              <Text style={{ color: palette.teal, fontSize: 13.5, fontWeight: '600' }}>{showAllFeed ? 'Tutup' : 'Lihat semua'}</Text>
              <AppIcon name={showAllFeed ? 'chevron-up' : 'chevron-forward'} size={14} color={palette.teal} />
            </Pressable>
          )}
        </View>

        {recentPing || recentEvent ? (
          <View>
            {(showAllFeed ? props.pings.slice(0, 6) : recentPing ? [recentPing] : []).map((ping, idx) => {
              const sender = props.members.find(m => m.user_id === ping.user_id);
              const key = `ping:${ping.id}`;
              if (dismissedFeed.includes(key)) return null;
              if (!feedDismiss.has(key)) feedDismiss.set(key, new Animated.Value(0));
              const panHandlers = feedPan(key).panHandlers;
              return (
                <Animated.View key={ping.id} {...panHandlers} style={{ flexDirection: 'row', alignItems: 'center', gap: 12, paddingVertical: 11, borderTopWidth: idx > 0 ? StyleSheet.hairlineWidth : 0, borderTopColor: palette.line, transform: [{ translateX: feedDismiss.get(key)! }] }}>
                  <View style={{ width: 38, height: 38, borderRadius: 19, backgroundColor: palette.mint, alignItems: 'center', justifyContent: 'center' }}>
                    <DoodleIcon name="chat" size={20} />
                  </View>
                  <View style={{ flex: 1, minWidth: 0 }}>
                    <Text numberOfLines={1} style={{ color: palette.ink, fontSize: 14.5, fontWeight: '700' }}>{sender?.nickname || t('Member', 'Anggota')}</Text>
                    <Text numberOfLines={2} style={{ color: palette.secondary, fontSize: 13, marginTop: 1 }}>{friendlyPingText(ping.message)}</Text>
                    {(ping.message.startsWith('SOS:') || ping.message.startsWith('CHECKIN:')) && typeof ping.latitude === 'number' && typeof ping.longitude === 'number' && (
                      <Pressable accessibilityRole="link" onPress={() => Linking.openURL('https://www.google.com/maps/search/?api=1&query=' + ping.latitude + ',' + ping.longitude)} style={{ alignSelf: 'flex-start', paddingTop: 4 }}>
                        <Text style={{ color: palette.teal, fontSize: 12.5, fontWeight: '700' }}>{t('Open location', 'Buka lokasi')}</Text>
                      </Pressable>
                    )}
                  </View>
                  <Text style={{ color: palette.muted, fontSize: 12.5, fontVariant: ['tabular-nums'] }}>{formatClock24(ping.created_at)}</Text>
                </Animated.View>
              );
            })}
            {(showAllFeed ? props.events.slice(0, 4) : recentEvent ? [recentEvent] : []).map((ev, idx) => {
              const evPlace = props.places.find(p => p.id === ev.place_id);
              const evMember = props.members.find(m => m.user_id === ev.user_id);
              const key = `event:${ev.id}`;
              if (dismissedFeed.includes(key)) return null;
              if (!feedDismiss.has(key)) feedDismiss.set(key, new Animated.Value(0));
              const panHandlers = feedPan(key).panHandlers;
              return (
                <Animated.View key={ev.id} {...panHandlers} style={{ flexDirection: 'row', alignItems: 'center', gap: 12, paddingVertical: 11, borderTopWidth: (recentPing || idx > 0) ? StyleSheet.hairlineWidth : 0, borderTopColor: palette.line, transform: [{ translateX: feedDismiss.get(key)! }] }}>
                  <View style={{ width: 38, height: 38, borderRadius: 19, backgroundColor: '#FDEEEB', alignItems: 'center', justifyContent: 'center' }}>
                    <DoodleIcon name="pin" size={20} />
                  </View>
                  <View style={{ flex: 1, minWidth: 0 }}>
                    <Text numberOfLines={1} style={{ color: palette.ink, fontSize: 14.5, fontWeight: '700' }}>
                      {ev.kind === 'arrived' ? 'Tiba di' : 'Pergi dari'} {evPlace?.name || 'tempat'}
                    </Text>
                    {showAllFeed && evMember ? <Text numberOfLines={1} style={{ color: palette.secondary, fontSize: 12.5, marginTop: 1 }}>{evMember.nickname}</Text> : null}
                  </View>
                  <Text style={{ color: palette.muted, fontSize: 12.5, fontVariant: ['tabular-nums'] }}>{formatClock24(ev.occurred_at)}</Text>
                </Animated.View>
              );
            })}
          </View>
        ) : (
          <Text style={{ color: palette.muted, fontSize: 13, paddingVertical: 8 }}>Belum ada kabar hari ini.</Text>
        )}
      </View>

      <View style={{ height: StyleSheet.hairlineWidth, backgroundColor: palette.line }} />

      {remainingSec > 0 && (
        <Text style={{ color: palette.muted, fontSize: 12, textAlign: 'center', marginTop: -8 }}>
          {t(`Wait ${remainingSec}s before sending again`, `Tunggu ${remainingSec} detik untuk kirim lagi`)}
        </Text>
      )}

      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10, paddingTop: 2 }}>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel="Bagikan kabar"
          onPress={() => setShareSheetOpen(true)}
          style={({ pressed }) => [{
            width: 42, height: 42, borderRadius: 21,
            backgroundColor: pressed ? palette.line : palette.soft,
            alignItems: 'center', justifyContent: 'center',
          }]}
        >
          <AppIcon name="add" size={22} color={palette.ink} />
        </Pressable>
        <View style={{ flex: 1, backgroundColor: palette.soft, borderRadius: 999, paddingHorizontal: 16, minHeight: 44, justifyContent: 'center' }}>
          <TextInput
            accessibilityLabel={t('Write a short message', 'Tulis kabar')}
            value={note}
            onChangeText={setNote}
            onSubmitEditing={sendNote}
            returnKeyType="send"
            maxLength={100}
            placeholder="Tulis kabar..."
            placeholderTextColor={palette.muted}
            style={{ color: palette.ink, fontSize: 14.5, paddingVertical: 8 }}
          />
        </View>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={t('Send note', 'Kirim kabar')}
          disabled={!note.trim() || pingLocked}
          onPress={sendNote}
          style={({ pressed }) => [{
            width: 42, height: 42, borderRadius: 21,
            backgroundColor: note.trim() && !pingLocked ? palette.teal : '#A9D6CC',
            alignItems: 'center', justifyContent: 'center',
            opacity: pressed ? 0.8 : 1,
          }]}
        >
          <AppIcon name="send" size={18} color={palette.pureWhite} />
        </Pressable>
      </View>

      <Modal transparent statusBarTranslucent visible={shareSheetOpen} animationType="fade" onRequestClose={() => setShareSheetOpen(false)}>
        <View style={{ flex: 1, backgroundColor: 'rgba(15, 23, 42, 0.35)', justifyContent: 'flex-end' }}>
          <Pressable style={StyleSheet.absoluteFill} onPress={() => setShareSheetOpen(false)} />
          <View style={{ backgroundColor: palette.white, borderTopLeftRadius: 26, borderTopRightRadius: 26, paddingHorizontal: 22, paddingTop: 12, paddingBottom: Math.max(insets.bottom + 20, 28), gap: 18 }}>
            <View style={{ width: 40, height: 4, borderRadius: 2, backgroundColor: '#D9DFE3', alignSelf: 'center' }} />
            <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }}>
              <Text style={{ color: palette.ink, fontSize: 19, fontWeight: '800', letterSpacing: -0.3 }}>Bagikan kabar</Text>
              <Pressable accessibilityRole="button" onPress={() => setShareSheetOpen(false)} hitSlop={10} style={{ width: 32, height: 32, borderRadius: 16, alignItems: 'center', justifyContent: 'center' }}>
                <AppIcon name="close" size={22} color={palette.ink} />
              </Pressable>
            </View>

            <View style={{ gap: 12 }}>
              <Text style={{ color: palette.muted, fontSize: 13.5, fontWeight: '600' }}>Status singkat</Text>
              <View style={{ flexDirection: 'row', alignItems: 'flex-start', justifyContent: 'space-between', gap: 8 }}>
                {STATUS_DOODLES.map(status => (
                  <DoodleActionButton
                    key={status.label}
                    icon={status.icon}
                    label={status.label}
                    disabled={pingLocked}
                    idle={status.icon === 'rest'}
                    onPress={() => { sendPingLimited(`STATUS: ${status.label}`); setShareSheetOpen(false); }}
                  />
                ))}
              </View>
              <View style={{ flexDirection: 'row', gap: 8, marginTop: 4 }}>
                {['Happy', 'Capek', 'Laper', 'Kangen'].map(mood => (
                  <Pressable
                    key={mood}
                    accessibilityRole="button"
                    disabled={pingLocked}
                    onPress={() => { sendPingLimited(`STATUS: ${mood}`); setShareSheetOpen(false); }}
                    style={({ pressed }) => [{ flex: 1, paddingVertical: 7, borderRadius: 999, backgroundColor: pressed ? palette.line : palette.mint, alignItems: 'center', opacity: pingLocked ? 0.45 : 1 }]}
                  >
                    <Text style={{ color: palette.teal, fontSize: 12.5, fontWeight: '700' }}>{mood}</Text>
                  </Pressable>
                ))}
              </View>
            </View>

            <View style={{ height: StyleSheet.hairlineWidth, backgroundColor: palette.line }} />

            <View style={{ gap: 4 }}>
              <Pressable
                accessibilityRole="button"
                onPress={() => { if (activeTripPlace) { props.onSendPing(`TRIP_CANCEL:${activeTripPlace.id}`); setShareSheetOpen(false); } else { setReminderPickerOpen(false); setTripPickerOpen(!tripPickerOpen); } }}
                style={({ pressed }) => [{ flexDirection: 'row', alignItems: 'center', gap: 14, paddingVertical: 10, opacity: pressed ? 0.7 : 1 }]}
              >
                <DoodleIcon name="trip" size={28} />
                <View style={{ flex: 1, minWidth: 0 }}>
                  <Text numberOfLines={1} style={{ color: palette.ink, fontSize: 15, fontWeight: '700' }}>
                    {activeTripPlace ? `Menuju ${activeTripPlace.name}` : 'Bagikan perjalanan'}
                  </Text>
                  <Text numberOfLines={1} style={{ color: activeTripPlace ? palette.teal : palette.muted, fontSize: 13, marginTop: 1 }}>
                    {activeTripPlace ? 'Sedang dibagikan · ketuk untuk selesai' : 'Selesai saat tiba'}
                  </Text>
                </View>
                <AppIcon name={activeTripPlace ? 'close-circle' : tripPickerOpen ? 'chevron-down' : 'chevron-forward'} size={18} color={activeTripPlace ? palette.coral : palette.muted} />
              </Pressable>

              {tripPickerOpen && !activeTripPlace && (
                <View style={{ paddingVertical: 8, gap: 8 }}>
                  <Text style={{ color: palette.ink, fontSize: 13, fontWeight: '700' }}>Pilih tempat tujuan</Text>
                  {props.places.length ? (
                    <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 6 }}>
                      {props.places.map(place => (
                        <Pressable key={place.id} accessibilityRole="button" onPress={() => { props.onSendPing(`TRIP_START:${place.id}`); setTripPickerOpen(false); setShareSheetOpen(false); }} style={({ pressed }) => [{ paddingHorizontal: 12, paddingVertical: 8, borderRadius: 999, backgroundColor: pressed ? palette.line : palette.mint }]}>
                          <Text style={{ color: palette.teal, fontSize: 13, fontWeight: '600' }}>{place.name}</Text>
                        </Pressable>
                      ))}
                    </View>
                  ) : <Text style={{ color: palette.muted, fontSize: 12.5 }}>Simpan tempat tujuan dulu di tab Tempat.</Text>}
                </View>
              )}

              <Pressable
                accessibilityRole="button"
                onPress={() => { if (pendingReminder) { cancelReminder(); setShareSheetOpen(false); } else { setTripPickerOpen(false); setReminderPickerOpen(!reminderPickerOpen); } }}
                style={({ pressed }) => [{ flexDirection: 'row', alignItems: 'center', gap: 14, paddingVertical: 10, opacity: pressed ? 0.7 : 1 }]}
              >
                <DoodleIcon name="reminder" size={28} />
                <View style={{ flex: 1, minWidth: 0 }}>
                  <Text numberOfLines={1} style={{ color: palette.ink, fontSize: 15, fontWeight: '700' }}>
                    {pendingReminder ? `Pengingat pukul ${formatClock24(pendingReminder.due_at)}` : 'Pengingat tiba'}
                  </Text>
                  <Text numberOfLines={1} style={{ color: pendingReminder ? palette.teal : palette.muted, fontSize: 13, marginTop: 1 }}>
                    {pendingReminder ? 'Ketuk untuk batal' : 'Cek jika belum sampai'}
                  </Text>
                </View>
                <AppIcon name={pendingReminder ? 'close-circle' : reminderPickerOpen ? 'chevron-down' : 'chevron-forward'} size={18} color={pendingReminder ? palette.coral : palette.muted} />
              </Pressable>

              {reminderPickerOpen && !pendingReminder && (
                <View style={{ paddingVertical: 8, gap: 10 }}>
                  <Text style={{ color: palette.ink, fontSize: 13, fontWeight: '700' }}>Ingatkan jika {partner?.nickname || 'pasangan'} belum tiba</Text>
                  <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 6 }}>
                    {props.places.map(place => (
                      <Pressable key={place.id} accessibilityRole="button" onPress={() => setReminderPlaceId(place.id)} style={{ paddingHorizontal: 12, paddingVertical: 7, borderRadius: 999, backgroundColor: reminderPlaceId === place.id ? palette.teal : palette.soft }}>
                        <Text style={{ color: reminderPlaceId === place.id ? palette.pureWhite : palette.ink, fontSize: 13, fontWeight: '600' }}>{place.name}</Text>
                      </Pressable>
                    ))}
                  </View>
                  <View style={{ flexDirection: 'row', gap: 6 }}>
                    {[15, 30, 60, 120].map(minutes => (
                      <Pressable key={minutes} accessibilityRole="button" onPress={() => setReminderMinutes(minutes)} style={{ flex: 1, paddingVertical: 7, borderRadius: 8, alignItems: 'center', backgroundColor: reminderMinutes === minutes ? palette.teal : palette.soft }}>
                        <Text style={{ color: reminderMinutes === minutes ? palette.pureWhite : palette.ink, fontSize: 12.5, fontWeight: '600' }}>{minutes}m</Text>
                      </Pressable>
                    ))}
                  </View>
                  <Pressable accessibilityRole="button" disabled={!partner || !reminderPlaceId} onPress={async () => { await saveReminder(); setShareSheetOpen(false); }} style={{ minHeight: 42, justifyContent: 'center', backgroundColor: palette.teal, borderRadius: 12, opacity: partner && reminderPlaceId ? 1 : 0.45 }}>
                    <Text style={{ color: palette.pureWhite, fontSize: 14, textAlign: 'center', fontWeight: '700' }}>Aktifkan pengingat</Text>
                  </Pressable>
                </View>
              )}
            </View>
          </View>
        </View>
      </Modal>
    </FadeSlideIn>}
    {section === 'members' && <FadeSlideIn style={{ gap: 14 }}>
      <NewYearBanner
        partnerName={partner?.nickname}
        onThrowFirework={wish => {
          sendPingLimited(wish ? `Harapan 2027: ${wish}` : 'Mengirim kembang api Tahun Baru 2027!');
          if (partner) props.onMemberSelect(partner.user_id);
        }}
      />

      {partner && partnerMeta ? (
        <View style={{ borderWidth: 1, borderColor: palette.line, borderRadius: 18, overflow: 'hidden', backgroundColor: palette.white }}>
          <Pressable
            accessibilityRole="button"
            onPress={() => props.onMemberSelect(partner.user_id)}
            style={({ pressed }) => [{ flexDirection: 'row', alignItems: 'center', gap: 14, paddingHorizontal: 16, paddingTop: 16, paddingBottom: 12, backgroundColor: pressed ? palette.soft : palette.white }]}
          >
            <View>
              <Avatar member={partner} uri={props.avatars[partner.user_id]} size={56} ring={partnerMeta.fresh ? palette.tealBright : palette.offline} inactive={!partnerMeta.fresh} />
              <View style={{ position: 'absolute', right: 0, bottom: 0, width: 14, height: 14, borderRadius: 7, backgroundColor: partnerMeta.fresh ? palette.live : palette.offline, borderWidth: 2.5, borderColor: palette.white }} />
            </View>
            <View style={{ flex: 1, minWidth: 0 }}>
              <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
                <Text numberOfLines={1} style={{ color: palette.ink, fontSize: 20, fontWeight: '800', letterSpacing: -0.5 }}>{partner.nickname}</Text>
                {partnerMeta.fresh && partnerMeta.speed >= 10 ? (
                  <View style={{ paddingHorizontal: 8, paddingVertical: 2, borderRadius: 999, backgroundColor: palette.mint }}>
                    <Text style={{ color: palette.teal, fontSize: 11, fontWeight: '800', fontVariant: ['tabular-nums'] }}>{Math.round(partnerMeta.speed)} km/j</Text>
                  </View>
                ) : partnerStatusText ? (
                  <View style={{ paddingHorizontal: 8, paddingVertical: 2, borderRadius: 999, backgroundColor: palette.mint }}>
                    <Text numberOfLines={1} style={{ color: palette.teal, fontSize: 11, fontWeight: '700' }}>{partnerStatusText}</Text>
                  </View>
                ) : null}
              </View>
              <Text numberOfLines={2} style={{ color: partnerMeta.fresh && partnerMeta.speed >= 3 ? palette.teal : palette.secondary, fontSize: 13, lineHeight: 18, fontWeight: '500', marginTop: 2 }}>
                {!partnerMeta.fresh && typeof partnerMeta.point?.battery_pct === 'number'
                  ? `${partnerMeta.status} · baterai terakhir ${partnerMeta.point.battery_pct}%`
                  : partnerMeta.status}
              </Text>
            </View>
            {partnerPoint && (
              <Pressable
                accessibilityRole="button"
                accessibilityLabel={t('Share location link', 'Bagikan titik lokasi')}
                hitSlop={8}
                onPress={() => Share.share({ message: `Lokasi ${partner.nickname}: https://maps.google.com/?q=${partnerPoint.latitude},${partnerPoint.longitude}` }).catch(() => {})}
                style={({ pressed }) => [{ width: 32, height: 32, borderRadius: 16, backgroundColor: pressed ? palette.line : palette.soft, alignItems: 'center', justifyContent: 'center' }]}
              >
                <AppIcon name="share-outline" size={16} color={palette.teal} />
              </Pressable>
            )}
            {typeof partnerMeta.point?.battery_pct === 'number' && (
              <View style={{ flexDirection: 'row', alignItems: 'center', gap: 4, paddingHorizontal: 9, paddingVertical: 5, borderRadius: 999, backgroundColor: partnerMeta.lowBattery ? palette.coralSoft : palette.mint }}>
                {partnerMeta.point.battery_charging
                  ? <BatteryChargeIcon color={palette.teal} size={18} />
                  : <AppIcon name={partnerMeta.lowBattery ? 'battery-dead' : partnerMeta.point.battery_pct < 60 ? 'battery-half' : 'battery-full'} size={13} color={partnerMeta.lowBattery ? palette.coral : palette.teal} />}
                <Text style={{ color: partnerMeta.lowBattery ? palette.coral : palette.teal, fontSize: 12, fontWeight: '700', fontVariant: ['tabular-nums'] }}>
                  {partnerMeta.point.battery_charging ? `Charger · ${partnerMeta.point.battery_pct}%` : `${partnerMeta.point.battery_pct}%`}
                </Text>
              </View>
            )}
          </Pressable>

          {partnerTripPlace && <View style={{ paddingHorizontal: 16, paddingBottom: 10, gap: 5 }}><Text style={{ color: palette.teal, fontSize: 12.5, fontWeight: '700' }}>{partner.nickname} menuju {partnerTripPlace.name}</Text>{tripDistanceKm === null ? <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}><Text style={{ color: palette.secondary, fontSize: 12 }}>Menghitung jarak jalan</Text><BouncingDots color={palette.teal} size={4} /></View> : <Text style={{ color: palette.secondary, fontSize: 12 }}>{`${tripDistanceKm.toFixed(1)} km tersisa · sekitar ${tripEtaMinutes} menit`}</Text>}</View>}
          {partnerMeta.together && (
            <View style={{ paddingHorizontal: 16, paddingBottom: 10 }}>
              <SoulMascotBanner
                title={t(`You & ${partner.nickname} are together!`, `Kamu & ${partner.nickname} lagi bareng!`)}
                subtitle={t('Enjoy your time together', 'Selamat menikmati waktu bareng')}
                tone="mint"
                mood="together"
              />
            </View>
          )}
          {!partnerMeta.fresh && (
            <View style={{ paddingHorizontal: 16, paddingBottom: 10 }}>
              <SoulMascotBanner
                title={partnerMeta.point ? t('Waiting for a fresh signal', 'Menunggu sinyal terbaru') : t('Location is paused', 'Lokasi sedang dijeda')}
                subtitle={t('Ask them to open Soulmaps or set battery to Unrestricted', 'Minta buka Soulmaps sebentar atau atur baterai ke Tidak dibatasi')}
                tone="soft"
                mood="sleepy"
              />
            </View>
          )}
          {new Date(now).getHours() >= 21 && partnerMeta.fresh && !partnerMeta.together && (
            <Pressable
              accessibilityRole="button"
              disabled={pingLocked}
              onPress={() => sendPingLimited('CHECKIN_REQUEST: Udah mau pulang belum bub?')}
              style={({ pressed }) => [{ marginHorizontal: 16, marginBottom: 10, paddingHorizontal: 12, paddingVertical: 8, borderRadius: 12, backgroundColor: pressed ? palette.line : palette.mint, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', opacity: pingLocked ? 0.45 : 1 }]}
            >
              <Text style={{ color: palette.teal, fontSize: 12.5, fontWeight: '700' }}>Sudah malam · Tanya udah mau pulang?</Text>
              <AppIcon name="send-outline" size={14} color={palette.teal} />
            </Pressable>
          )}
          {(partnerMeta.distanceLabel || partnerWeather) && <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12, paddingHorizontal: 16, paddingBottom: 14 }}>
            {partnerMeta.distanceLabel && (
              partnerMeta.together ? (
                <View style={{ flexDirection: 'row', alignItems: 'center', gap: 5, paddingHorizontal: 10, paddingVertical: 4, borderRadius: 999, backgroundColor: '#FDEEEB' }}>
                  <AppIcon name="heart" size={14} color="#EE6B58" />
                  <Text style={{ color: '#D9534F', fontSize: 13, fontWeight: '700' }}>Lagi bareng</Text>
                </View>
              ) : (
                <View style={{ flexDirection: 'row', alignItems: 'center', gap: 5 }}>
                  <AppIcon name="location-outline" size={16} color={palette.ink} />
                  <Text style={{ color: palette.ink, fontSize: 15, fontWeight: '700', fontVariant: ['tabular-nums'] }}>{partnerMeta.distanceLabel}</Text>
                </View>
              )
            )}
            {partnerMeta.distanceLabel && partnerWeather && <View style={{ width: 1, height: 16, backgroundColor: palette.line }} />}
            {partnerWeather && (
              <View style={{ flexDirection: 'row', alignItems: 'center', gap: 5, paddingHorizontal: 10, paddingVertical: 4, borderRadius: 999, backgroundColor: palette.mint }}>
                <AppIcon name={partnerWeather.isRain ? 'rainy-outline' : 'partly-sunny-outline'} size={15} color={palette.teal} />
                <Text style={{ color: palette.teal, fontSize: 12.5, fontWeight: '700', fontVariant: ['tabular-nums'] }}>
                  {partnerWeather.tempC}°C · {partnerWeather.label}
                </Text>
              </View>
            )}
          </View>}

          <View style={{ flexDirection: 'row', gap: 6, paddingHorizontal: 16, paddingBottom: 14 }}>
            {([
              { kind: 'route', icon: 'navigate', label: t('Route', 'Rute'), primary: true },
              { kind: 'pickup', icon: 'car', label: t('Pick up', 'Jemput'), primary: false },
              { kind: 'whatsapp', icon: 'logo-whatsapp', label: 'WhatsApp', primary: false },
            ] as const).map(action => <Pressable
              key={action.kind}
              accessibilityRole="button"
              onPress={() => {
                if (action.kind === 'pickup') {
                  if (!pingLocked) sendPingLimited('Aku otw jemput ya!');
                  contact(partner.user_id, 'route');
                } else {
                  contact(partner.user_id, action.kind);
                }
              }}
              style={({ pressed }) => [{
                flex: 1, minHeight: 42, borderRadius: 12, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 6,
                backgroundColor: action.primary ? palette.teal : pressed ? palette.soft : 'transparent',
                opacity: action.primary && pressed ? 0.85 : 1,
              }]}
            >
              <AppIcon name={action.icon} size={16} color={action.primary ? palette.pureWhite : palette.ink} />
              <Text style={{ color: action.primary ? palette.pureWhite : palette.ink, fontSize: 13.5, fontWeight: '700' }}>{action.label}</Text>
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

      {others.length > 0 && <Card flush>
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
                <Avatar member={member} uri={props.avatars[member.user_id]} size={44} inactive={!meta.fresh} />
                <View style={{ position: 'absolute', right: -1, bottom: -1, width: 12, height: 12, borderRadius: 6, backgroundColor: meta.fresh ? palette.live : palette.offline, borderWidth: 2, borderColor: palette.white }} />
              </View>
              <View style={{ flex: 1, minWidth: 0 }}>
                <Text numberOfLines={1} style={{ color: palette.ink, fontSize: 15.5, fontWeight: '700', letterSpacing: -0.2 }}>
                  {member.nickname}{isMe ? ` (${t('You', 'Kamu')})` : ''}
                </Text>
                <Text numberOfLines={1} style={{ color: meta.fresh && meta.speed >= 3 ? palette.teal : palette.muted, fontSize: 12.5, marginTop: 1 }}>
                  {meta.status}
                </Text>
              </View>
              {typeof meta.point?.battery_pct === 'number' && (
                <View style={{ flexDirection: 'row', alignItems: 'center', gap: 4, paddingHorizontal: 9, paddingVertical: 5, borderRadius: 999, backgroundColor: meta.lowBattery ? palette.coralSoft : palette.mint }}>
                  {meta.point.battery_charging
                    ? <BatteryChargeIcon color={palette.teal} size={16} />
                    : <AppIcon name={meta.lowBattery ? 'battery-dead' : meta.point.battery_pct < 60 ? 'battery-half' : 'battery-full'} size={12} color={meta.lowBattery ? palette.coral : palette.teal} />}
                  <Text style={{ color: meta.lowBattery ? palette.coral : palette.teal, fontSize: 12, fontWeight: '700', fontVariant: ['tabular-nums'] }}>
                    {meta.point.battery_charging ? `Charger · ${meta.point.battery_pct}%` : `${meta.point.battery_pct}%`}
                  </Text>
                </View>
              )}
            </Pressable>
          </View>;
        })}
      </Card>}
    </FadeSlideIn>}

    {section === 'pets' && <FadeSlideIn><PetsSection groupId={props.group.id} memberName={meMember?.nickname || 'Anggota'} onSendPing={props.onSendPing} /></FadeSlideIn>}
    {section === 'games' && (
      <GamesSection
        groupId={props.group.id}
        userId={props.userId}
        myName={meMember?.nickname || 'Kamu'}
        myAvatar={props.avatars[props.userId]}
        partnerId={partner?.user_id}
        partnerAvatar={partner ? props.avatars[partner.user_id] : undefined}
        profileEmail={props.profileEmail}
        partnerName={partner?.nickname || 'Pasangan'}
        onSendPing={props.onSendPing}
      />
    )}
    {section === 'ramadhan' && isRamadhanTabVisible(now) && (
      <FadeSlideIn>
        <RamadhanSection
          profileEmail={props.profileEmail}
          latitude={own?.latitude}
          longitude={own?.longitude}
          partnerName={partner?.nickname}
          onSendPing={sendPingLimited}
        />
      </FadeSlideIn>
    )}
    {section === 'members' && <Card flush>
      <Pressable
        accessibilityRole="button"
        onPress={() => setActivityOpen(!activityOpen)}
        style={({ pressed }) => [{ flexDirection: 'row', alignItems: 'center', gap: 12, paddingHorizontal: 14, paddingVertical: 14, backgroundColor: pressed ? palette.soft : palette.white }]}
      >
        <AppIcon name="calendar-outline" size={20} color={palette.teal} />
        <Text style={{ flex: 1, color: palette.ink, fontSize: 15, fontWeight: '700' }}>Aktivitas hari ini</Text>
        <AppIcon name={activityOpen ? 'chevron-down' : 'chevron-forward'} size={17} color={palette.muted} />
      </Pressable>
      {activityOpen && <>
        <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingHorizontal: 14, paddingVertical: 12, borderTopWidth: 1, borderColor: palette.line }}>
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 14 }}>
            <View>
              <Text style={{ color: palette.ink, fontSize: 17, fontWeight: '800', fontVariant: ['tabular-nums'] }}>{todayPlaces.size}</Text>
              <Text style={{ color: palette.muted, fontSize: 11.5 }}>Tempat</Text>
            </View>
            <View style={{ width: 1, height: 22, backgroundColor: palette.line }} />
            <View>
              <Text style={{ color: palette.ink, fontSize: 17, fontWeight: '800', fontVariant: ['tabular-nums'] }}>{todayEvents.length}</Text>
              <Text style={{ color: palette.muted, fontSize: 11.5 }}>Tiba / pergi</Text>
            </View>
          </View>
          <Text style={{ color: palette.muted, fontSize: 12 }}>Detail di tab Riwayat</Text>
        </View>
        {todayEvents.slice(0, 5).map(event => (
          <View key={event.id} style={{ flexDirection: 'row', alignItems: 'center', gap: 10, paddingHorizontal: 14, paddingVertical: 10, borderTopWidth: 1, borderColor: palette.line }}>
            <View style={{ width: 7, height: 7, borderRadius: 3.5, backgroundColor: event.kind === 'arrived' ? palette.teal : palette.muted }} />
            <Text numberOfLines={1} style={{ flex: 1, color: palette.ink, fontSize: 13.5 }}>
              <Text style={{ fontWeight: '600' }}>{props.members.find(member => member.user_id === event.user_id)?.nickname || 'Anggota'}</Text> {event.kind === 'arrived' ? 'tiba di' : 'pergi dari'} {props.places.find(place => place.id === event.place_id)?.name || 'tempat'}
            </Text>
            <Text style={{ color: palette.muted, fontSize: 12.5, fontVariant: ['tabular-nums'] }}>{formatClock24(event.occurred_at)}</Text>
          </View>
        ))}
      </>}
    </Card>}
  </View>;
}
