import { useEffect, useMemo, useRef, useState, type RefObject } from 'react';
import { Animated, Image, Linking, Modal, PanResponder, Pressable, ScrollView, Share, StyleSheet, Text, useWindowDimensions, Vibration, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import type { Group, Journey, Member, Ping, Place, PlaceAlertPreference, PlaceEvent, Position, RoutePoint } from './types';
import { PremiumSheet, type SheetTab } from './sheet/PremiumSheet';
import { AccountPanel } from './sheet/AccountPanel';
import { GroupPicker } from './GroupPicker';
import { GroupFormScreen } from './GroupFormScreen';
import { colors, styles } from './styles';
import { AppIcon, type IconName } from './AppIcon';
import { DoodleIcon, type DoodleName } from './sheet/DoodleIcons';
import { DockTab, IndeterminateBar, ToastPop } from './MotionPrimitives';
import { stayLabel } from '../lib/stayDuration';
import { isPositionFresh } from '../lib/tracking';
import { friendlyPingText } from '../lib/activityText';
import { groupRouteByDay } from '../lib/routeTimeline';
import { LeafletMap, type LeafletMapRef, type MapStyle } from './LeafletMap';
import { useAppDialog } from './AppDialog';
import { useLanguage } from '../lib/i18n';
import { useTheme } from '../lib/theme';
import { SosCountdown } from './SosCountdown';
import { GpsCameraModal } from './GpsCameraModal';
import { NotificationCenter } from './NotificationCenter';
import { useReducedMotion } from '../lib/useReducedMotion';
import * as Clipboard from 'expo-clipboard';

const COUPLE_EMBLEM = require('../assets/couple-emblem.jpg');

type Props = {
  group: Group; groups: Group[]; userId: string; members: Member[]; avatars: Record<string, string>; phones: Record<string, string>;
  positions: Position[]; stays: Record<string, string>; journeys: Record<string, Journey>; places: Place[]; events: PlaceEvent[]; pings: Ping[]; route: RoutePoint[]; routeUser: string | null;
  placeAlertPreferences: PlaceAlertPreference[];
  draftPlace: { latitude: number; longitude: number } | null; placeName: string; placeRadius: number; sharing: boolean;
  backgroundSharing: boolean; localAlerts: boolean; pushEnabled: boolean; pushAvailable: boolean; busy: boolean; connectionIssue: boolean; mapRef: RefObject<LeafletMapRef | null>;
  onRotateCode: () => void; onLeaveGroup: () => void; onSharingChange: (value: boolean) => void; onRefresh: () => void; refreshing: boolean;
  onLocalAlertsChange: (value: boolean) => void; onPushChange: (value: boolean) => void;
  onDraftPlaceChange: (value: { latitude: number; longitude: number }) => void;
  onStartPlace: () => void;
  onPlaceNameChange: (value: string) => void; onPlaceRadiusChange: (value: number) => void; onSavePlace: () => void; onUpdatePlace: (place: Place, name: string, radius: number) => Promise<boolean>; onRemovePlace: (place: Place) => void;
  onPlaceAlertChange: (placeId: string, kind: 'arrived' | 'left_place', enabled: boolean) => void;
  onRouteChange: (userId: string) => void; onSignOut: () => void;
  nickname: string; groupName: string; inviteCode: string;
  onNicknameChange: (value: string) => void; onGroupNameChange: (value: string) => void;
  onInviteCodeChange: (value: string) => void; onChangeGroup: (create: boolean) => void;
  onSelectGroup: (group: Group) => void;
  profileEmail: string; onChangeAvatar: () => void; onRenameMember: (name: string) => void; onSaveContactPhone: (value: string) => void;
  onRenameGroup: (name: string) => void; onDeleteGroup: () => void; onTestLocalNotification: () => void; onSendPing: (message: string) => void;
};

const TAB_BAR_HEIGHT = 66;

const tabs: { key: SheetTab; icon: IconName; activeIcon: IconName }[] = [
  { key: 'people', icon: 'people-outline', activeIcon: 'people' },
  { key: 'routes', icon: 'compass-outline', activeIcon: 'compass' },
  { key: 'places', icon: 'location-outline', activeIcon: 'location' },
  { key: 'account', icon: 'person-circle-outline', activeIcon: 'person-circle' },
];

function FloatingButton({ icon, label, onPress, color, bg }: { icon: IconName; label: string; onPress: () => void; color?: string; bg?: string }) {
  return <Pressable
    accessibilityRole="button"
    accessibilityLabel={label}
    onPress={onPress}
    style={({ pressed }) => [{
      width: 44, height: 44, borderRadius: 22,
      backgroundColor: bg || colors.white,
      borderWidth: 1, borderColor: colors.line,
      alignItems: 'center', justifyContent: 'center',
      elevation: 3, shadowColor: '#191816', shadowOpacity: 0.08, shadowRadius: 8, shadowOffset: { width: 0, height: 2 },
    }, pressed && { backgroundColor: colors.soft, transform: [{ scale: 0.96 }] }]}
  ><AppIcon name={icon} size={20} color={color || colors.ink} /></Pressable>;
}

export function GroupDetail(props: Props) {
  const showDialog = useAppDialog();
  const { t, lang } = useLanguage();
  const { theme } = useTheme();
  const { height, width } = useWindowDimensions();
  const insets = useSafeAreaInsets();
  const reducedMotion = useReducedMotion();
  const tabBarHeight = TAB_BAR_HEIGHT + insets.bottom;
  const [tab, setTab] = useState<SheetTab>('people');
  const [expanded, setExpanded] = useState(false);
  const [minimized, setMinimized] = useState(false);
  const [mapStyle, setMapStyle] = useState<MapStyle>(() => {
    const saved = localStorage.getItem('soulmaps:map-style');
    return saved === 'liberty' || saved === 'bright' || saved === 'dark' ? saved : 'positron';
  });
  const autoDarkMap = localStorage.getItem('soulmaps:auto-dark-map') !== '0';
  const [styleMenuOpen, setStyleMenuOpen] = useState(false);
  const [quickChatOpen, setQuickChatOpen] = useState(false);
  const [cameraOpen, setCameraOpen] = useState(false);
  useEffect(() => { localStorage.setItem('soulmaps:map-style', mapStyle); }, [mapStyle]);
  const [groupMenu, setGroupMenu] = useState(false);
  const [groupFormMode, setGroupFormMode] = useState<'create' | 'join' | null>(null);
  const [sosOpen, setSosOpen] = useState(false);
  const [settingsOpen, setSettingsOpen] = useState(false);
  const [notificationsOpen, setNotificationsOpen] = useState(false);
  const [inviteOpen, setInviteOpen] = useState(false);
  const [inviteCopied, setInviteCopied] = useState(false);
  const [clock, setClock] = useState(() => Date.now());
  useEffect(() => { const timer = setInterval(() => setClock(Date.now()), 60_000); return () => clearInterval(timer); }, []);
  const hourNow = new Date(clock).getHours();
  const effectiveMapStyle: MapStyle = autoDarkMap && (hourNow >= 18 || hourNow < 6) ? 'dark' : mapStyle;
  const drawerWidth = width;
  const drawerX = useRef(new Animated.Value(-drawerWidth)).current;
  const openSettings = () => {
    drawerX.stopAnimation();
    drawerX.setValue(-drawerWidth);
    setSettingsOpen(true);
    if (reducedMotion) drawerX.setValue(0);
    else Animated.timing(drawerX, { toValue: 0, duration: 240, useNativeDriver: true }).start();
  };
  const closeSettings = () => {
    drawerX.stopAnimation();
    if (reducedMotion) { setSettingsOpen(false); return; }
    Animated.timing(drawerX, { toValue: -drawerWidth, duration: 200, useNativeDriver: true }).start(({ finished }) => {
      if (finished) setSettingsOpen(false);
    });
  };
  const [reaction, setReaction] = useState<{ icon: IconName; color: string; message: string; senderId?: string } | null>(null);
  const reactionSlide = useRef(new Animated.Value(18)).current;
  const reactionScale = useRef(new Animated.Value(0.86)).current;
  const reactionOpacity = useRef(new Animated.Value(0)).current;
  const lastSeenPing = useRef<number | null>(null);
  const reactionTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const centerTapTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const showReaction = (message: string, senderId?: string) => {
    const isLove = message.includes('Sayang') || message.includes('Love');
    const isSafe = message.includes('Hati-hati') || message.includes('Safe');
    const isWay = message.includes('sana') || message.includes('Way') || /\botw\b/i.test(message);
    const isCall = message.includes('Telepon') || message.includes('Call');
    const kind = isLove ? 'love' : isSafe ? 'safe' : isWay ? 'way' : isCall ? 'call' : 'note';
    const icon: IconName = isLove ? 'heart' : isSafe ? 'shield-checkmark-outline' : isWay ? 'navigate-outline' : isCall ? 'call-outline' : 'send-outline';
    setReaction({ icon, color: isLove ? colors.coral : colors.teal, message: friendlyPingText(message), senderId });
    props.mapRef.current?.playReactionSound(kind);
    if (reactionTimer.current) clearTimeout(reactionTimer.current);
    reactionSlide.stopAnimation();
    reactionScale.stopAnimation();
    reactionOpacity.stopAnimation();
    if (reducedMotion) {
      reactionSlide.setValue(0);
      reactionScale.setValue(1);
      reactionOpacity.setValue(1);
      reactionTimer.current = setTimeout(() => setReaction(null), 1600);
      return;
    }
    reactionSlide.setValue(18);
    reactionScale.setValue(0.86);
    reactionOpacity.setValue(0);
    Animated.parallel([
      Animated.spring(reactionScale, { toValue: 1, damping: 14, stiffness: 260, useNativeDriver: true }),
      Animated.timing(reactionSlide, { toValue: 0, duration: 220, useNativeDriver: true }),
      Animated.timing(reactionOpacity, { toValue: 1, duration: 180, useNativeDriver: true }),
    ]).start();
    reactionTimer.current = setTimeout(() => Animated.parallel([
      Animated.timing(reactionSlide, { toValue: -10, duration: 200, useNativeDriver: true }),
      Animated.timing(reactionScale, { toValue: 0.94, duration: 200, useNativeDriver: true }),
      Animated.timing(reactionOpacity, { toValue: 0, duration: 200, useNativeDriver: true }),
    ]).start(() => setReaction(null)), 1900);
  };
  useEffect(() => {
    const latest = props.pings[0];
    if (!latest) return;
    if (lastSeenPing.current !== null && latest.id > lastSeenPing.current && latest.user_id !== props.userId && !latest.message.startsWith('SOS:')) showReaction(latest.message, latest.user_id);
    lastSeenPing.current = latest.id;
  }, [props.pings, props.userId]);
  useEffect(() => () => { if (reactionTimer.current) clearTimeout(reactionTimer.current); if (centerTapTimer.current) clearTimeout(centerTapTimer.current); }, []);
  useEffect(() => { setGroupMenu(false); setGroupFormMode(null); setSettingsOpen(false); }, [props.group.id]);

  const collapsedHeight = Math.min(height * 0.34, 265);
  const expandedHeight = Math.min(height * 0.87, 760);
  const maxTranslate = Math.max(0, expandedHeight - collapsedHeight);
  const peekTranslate = Math.max(maxTranslate, expandedHeight - tabBarHeight - 92);

  // 0 = expanded, maxTranslate = collapsed (runs 100% on native UI thread via translateY)
  const translateY = useRef(new Animated.Value(maxTranslate)).current;
  const currentTranslate = useRef(maxTranslate);
  const dragStart = useRef(maxTranslate);

  useEffect(() => {
    if (!reducedMotion) return;
    translateY.stopAnimation();
    const target = expanded ? 0 : minimized ? peekTranslate : maxTranslate;
    translateY.setValue(target);
    currentTranslate.current = target;
    reactionSlide.stopAnimation();
    reactionScale.stopAnimation();
    reactionOpacity.stopAnimation();
    if (reaction) {
      reactionSlide.setValue(0);
      reactionScale.setValue(1);
      reactionOpacity.setValue(1);
    }
  }, [reducedMotion]);

  useEffect(() => {
    const sub = translateY.addListener(({ value }) => { currentTranslate.current = value; });
    return () => translateY.removeListener(sub);
  }, [translateY]);

  useEffect(() => {
    const target = expanded ? 0 : minimized ? peekTranslate : maxTranslate;
    currentTranslate.current = target;
    translateY.setValue(target);
  }, [maxTranslate, peekTranslate]);

  const moveSheet = (level: 'full' | 'half' | 'peek') => {
    setExpanded(level === 'full');
    if (level === 'full') setStyleMenuOpen(false);
    setMinimized(level === 'peek');
    const target = level === 'full' ? 0 : level === 'peek' ? peekTranslate : maxTranslate;
    translateY.stopAnimation();
    if (reducedMotion) {
      translateY.setValue(target);
      currentTranslate.current = target;
      return;
    }
    Animated.spring(translateY, {
      toValue: target,
      useNativeDriver: true,
      damping: 26,
      stiffness: 260,
      mass: 0.8,
    }).start();
  };

  const pan = useMemo(() => PanResponder.create({
    onStartShouldSetPanResponder: () => false,
    onMoveShouldSetPanResponder: (_, gesture) => Math.abs(gesture.dy) > 4,
    onPanResponderGrant: () => { translateY.stopAnimation(); dragStart.current = currentTranslate.current; },
    onPanResponderMove: (_, gesture) => {
      translateY.setValue(Math.max(0, Math.min(peekTranslate, dragStart.current + gesture.dy)));
    },
    onPanResponderRelease: (_, gesture) => {
      if (Math.abs(gesture.dy) < 8) return moveSheet(minimized ? 'half' : expanded ? 'half' : 'full');
      if (gesture.dy > 35 || gesture.vy > 0.35) return moveSheet(expanded ? 'half' : 'peek');
      if (gesture.dy < -35 || gesture.vy < -0.35) return moveSheet(minimized ? 'half' : 'full');
      const position = currentTranslate.current;
      moveSheet(position < maxTranslate / 2 ? 'full' : position < (maxTranslate + peekTranslate) / 2 ? 'half' : 'peek');
    },
  }), [maxTranslate, peekTranslate, expanded, minimized]);

  const openTab = (next: SheetTab) => {
    if (next === 'people' && tab === 'people') {
      moveSheet(minimized ? 'half' : 'peek');
      return;
    }
    setTab(next);
    moveSheet(next === 'account' ? 'full' : 'half');
  };
  const openGroupForm = (mode: 'create' | 'join') => { setGroupMenu(false); setGroupFormMode(mode); };
  const ownPosition = props.positions.find(point => point.user_id === props.userId);
  const onCenterPress = () => {
    if (centerTapTimer.current) {
      clearTimeout(centerTapTimer.current);
      centerTapTimer.current = null;
      setTab('people');
      moveSheet('half');
      props.mapRef.current?.fitMembers();
      return;
    }
    centerTapTimer.current = setTimeout(() => {
      centerTapTimer.current = null;
      if (ownPosition) props.mapRef.current?.animateToRegion({ latitude: ownPosition.latitude, longitude: ownPosition.longitude, latitudeDelta: 0.02, longitudeDelta: 0.02 }, 500);
      else showDialog({ title: t('Location unavailable', 'Lokasi belum tersedia'), message: t('Turn on location sharing and allow GPS permission so your position appears on the map.', 'Aktifkan berbagi lokasi dan izinkan GPS agar posisimu muncul di peta.'), tone: 'warning' });
    }, 280);
  };
  const focusMember = (userId: string) => {
    const position = props.positions.find(point => point.user_id === userId);
    if (!position) return showDialog({ title: t('Location unavailable', 'Lokasi belum tersedia'), message: t('This member has not shared a location yet.', 'Anggota ini belum membagikan lokasi.'), tone: 'info' });
    props.mapRef.current?.animateToRegion({ latitude: position.latitude, longitude: position.longitude, latitudeDelta: 0.012, longitudeDelta: 0.012 }, 500);
  };

  const markers = useMemo(() => props.positions.map(point => {
    const member = props.members.find(person => person.user_id === point.user_id);
    const isMe = point.user_id === props.userId;
    const fresh = isMe ? props.sharing : true;
    const speed = point.speed_kmh ?? props.journeys[point.user_id]?.speedKmh ?? 0;
    const elapsed = Math.max(0, Math.floor((clock - Date.parse(point.updated_at)) / 60_000));
    const agoText = elapsed < 60
      ? `${elapsed}m`
      : elapsed < 1440
        ? `${Math.floor(elapsed / 60)}${t('h', 'j')}${elapsed % 60 ? ` ${elapsed % 60}m` : ''}`
        : `${Math.floor(elapsed / 1440)}${t('d', 'h')}`;
    const label = fresh && speed >= 15
      ? `${t('Driving', 'Berkendara')} · ${speed} km/h`
      : fresh && speed >= 3
        ? `${t('Moving', 'Bergerak')} · ${speed} km/h`
        : fresh ? (stayLabel(props.stays[point.user_id], Date.now(), lang) || `${t('Updated', 'Diperbarui')} ${agoText} ${t('ago', 'lalu')}`)
          : Number.isFinite(elapsed) ? `${t('Last seen', 'Terakhir terlihat')} ${agoText} ${t('ago', 'lalu')}` : null;
    return {
      id: point.user_id,
      latitude: point.latitude,
      longitude: point.longitude,
      nickname: member?.nickname || '?',
      photo: props.avatars[point.user_id],
      label,
      batteryPct: fresh && typeof point.battery_pct === 'number' ? point.battery_pct : null,
      batteryCharging: Boolean(point.battery_charging),
      accent: fresh ? colors.teal : colors.muted,
      inactive: !fresh,
    };
  }), [props.positions, props.members, props.avatars, props.stays, props.journeys, props.sharing, props.userId, t, lang, clock]);

  const latestDayRoute = useMemo(() => {
    if (tab !== 'routes' || !props.route.length) return [];
    return groupRouteByDay(props.route, props.places, 'id')[0]?.trips.find(trip => trip.distanceKm >= 1)?.points || [];
  }, [tab, props.route, props.places]);

  return <View style={[styles.flex, { backgroundColor: colors.canvas }]}>
    <LeafletMap
      key={props.group.id}
      ref={props.mapRef}
      mapStyle={effectiveMapStyle}
      style={StyleSheet.absoluteFill}
      initialRegion={{ latitude: ownPosition?.latitude || props.positions[0]?.latitude || -6.2, longitude: ownPosition?.longitude || props.positions[0]?.longitude || 106.8, latitudeDelta: 0.08, longitudeDelta: 0.08 }}
      markers={markers}
      circles={tab === 'places' ? props.places : []}
      showPlaceLabels={false}
      draftPlace={null}
      route={latestDayRoute}
      matchRoads={tab === 'routes'}
    />

    {props.connectionIssue && <View pointerEvents="none" style={{ position: 'absolute', top: 74, left: 16, right: 16, minHeight: 40, flexDirection: 'row', alignItems: 'center', gap: 9, paddingHorizontal: 12, borderRadius: 12, backgroundColor: '#FFF8EB', borderWidth: 1, borderColor: '#E8D8B8' }}>
      <AppIcon name="cloud-offline-outline" size={17} color={colors.secondary} />
      <Text style={{ flex: 1, color: colors.ink, fontSize: 12.5, fontWeight: '600' }}>{t('Connection lost · showing last known data', 'Koneksi terputus · menampilkan data terakhir')}</Text>
    </View>}

    {!props.connectionIssue && props.sharing && !props.backgroundSharing && (
      <Pressable
        onPress={() => Linking.openSettings().catch(() => {})}
        style={({ pressed }) => [{
          position: 'absolute', top: 74, left: 16, right: 16,
          flexDirection: 'row', alignItems: 'center', gap: 9,
          paddingHorizontal: 13, paddingVertical: 9, borderRadius: 14,
          backgroundColor: pressed ? '#FBEFD9' : '#FFF8EB',
          borderWidth: 1, borderColor: '#E6CFA0',
          elevation: 3, shadowColor: '#191816', shadowOpacity: 0.08, shadowRadius: 8, shadowOffset: { width: 0, height: 2 },
        }]}
      >
        <AppIcon name="warning" size={16} color="#B45309" />
        <Text style={{ flex: 1, color: '#78350F', fontSize: 12, fontWeight: '700' }}>
          {t('Background location off · allow "All the time"', 'Lokasi latar belakang mati · aktifkan "Sepanjang waktu"')}
        </Text>
        <View style={{ paddingHorizontal: 10, paddingVertical: 4, borderRadius: 999, backgroundColor: '#0E5A4F' }}>
          <Text style={{ color: '#FFFFFF', fontSize: 11, fontWeight: '800' }}>{t('Fix', 'Atur')}</Text>
        </View>
      </Pressable>
    )}

    <View style={{
      position: 'absolute', top: 14, left: 16, right: 16, height: 52,
      backgroundColor: 'rgba(255,255,255,0.96)', borderRadius: 26, paddingHorizontal: 7,
      borderWidth: 1, borderColor: colors.line,
      flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 10,
      elevation: 4, shadowColor: '#191816', shadowOpacity: 0.09, shadowRadius: 12, shadowOffset: { width: 0, height: 4 },
    }}>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={t('Settings', 'Setelan')}
        onPress={openSettings}
        style={({ pressed }) => [{
          width: 38, height: 38, borderRadius: 19,
          backgroundColor: pressed ? colors.line : colors.soft,
          alignItems: 'center', justifyContent: 'center',
        }]}
      >
        <AppIcon name="settings-outline" size={20} color={colors.ink} />
      </Pressable>

      <Pressable
        accessibilityRole="button"
        onPress={() => setGroupMenu(true)}
        style={({ pressed }) => [{
          flex: 1, minWidth: 0, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 9,
          paddingVertical: 4, paddingHorizontal: 6, borderRadius: 18,
          opacity: pressed ? 0.72 : 1,
        }]}
      >
        {props.members.length > 0 && <View style={{ flexDirection: 'row', alignItems: 'center' }}>
          {props.members.slice(0, 3).map((member, index) => {
            const uri = props.avatars[member.user_id];
            const point = props.positions.find(position => position.user_id === member.user_id);
            const isMe = member.user_id === props.userId;
            const inactive = isMe ? !props.sharing : !point;
            return <View key={member.user_id} style={{ width: 28, height: 28, borderRadius: 14, marginLeft: index ? -8 : 0, borderWidth: 2, borderColor: colors.white, backgroundColor: colors.soft, alignItems: 'center', justifyContent: 'center', overflow: 'hidden' }}>
              {uri ? <Image source={{ uri }} fadeDuration={0} style={{ width: 28, height: 28, filter: inactive ? 'grayscale(1)' : undefined, opacity: inactive ? 0.72 : 1 }} /> : <Text style={{ color: colors.secondary, fontSize: 10, fontWeight: '700' }}>{member.nickname.slice(0, 1).toUpperCase()}</Text>}
            </View>;
          })}
        </View>}
        <View style={{ flexShrink: 1, minWidth: 0 }}>
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
            <Text numberOfLines={1} style={[styles.member, { flexShrink: 1, color: colors.ink, fontSize: 14.5, fontWeight: '800', letterSpacing: -0.3 }]}>{props.group.name}</Text>
            <View style={{ width: 7, height: 7, borderRadius: 4, backgroundColor: props.sharing ? '#14B8A6' : colors.muted }} />
          </View>
          <Text numberOfLines={1} style={{ color: colors.teal, fontSize: 11, fontWeight: '600', marginTop: 1 }}>
            {props.members.length} {t('members', 'anggota')} · {props.sharing ? t('Active', 'Aktif') : t('Paused', 'Dijeda')}
          </Text>
        </View>
      </Pressable>

      <Pressable
        accessibilityRole="button"
        accessibilityLabel="Kabar terbaru"
        onPress={() => setNotificationsOpen(true)}
        style={({ pressed }) => [{
          width: 38, height: 38, borderRadius: 19,
          backgroundColor: pressed ? colors.line : colors.soft,
          alignItems: 'center', justifyContent: 'center',
        }]}
      >
        <AppIcon name="notifications-outline" size={20} color={colors.ink} />
      </Pressable>
    </View>

    {!expanded && <Animated.View style={{ position: 'absolute', left: 16, bottom: expandedHeight + 14, flexDirection: 'row', gap: 10, transform: [{ translateY }] }}>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={t('Quick message', 'Kirim cepat')}
        onPress={() => { setStyleMenuOpen(false); setQuickChatOpen(current => !current); }}
        style={({ pressed }) => [{
          width: 44, height: 44, borderRadius: 14,
          backgroundColor: quickChatOpen ? '#FEF2F0' : colors.white,
          borderWidth: 1.2, borderColor: quickChatOpen ? '#E05A47' : '#F3CFC9',
          alignItems: 'center', justifyContent: 'center',
          elevation: 3, shadowColor: '#191816', shadowOpacity: 0.09, shadowRadius: 8, shadowOffset: { width: 0, height: 2 },
          opacity: pressed ? 0.85 : 1, transform: [{ scale: pressed ? 0.94 : 1 }],
        }]}
      >
        <AppIcon name="heart" size={20} color="#E05A47" />
      </Pressable>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel="SoulMaps Camera"
        onPress={() => { setQuickChatOpen(false); setStyleMenuOpen(false); setCameraOpen(true); }}
        style={({ pressed }) => [{
          width: 44, height: 44, borderRadius: 14,
          backgroundColor: colors.white,
          borderWidth: 1, borderColor: colors.line,
          alignItems: 'center', justifyContent: 'center',
          elevation: 3, shadowColor: '#191816', shadowOpacity: 0.09, shadowRadius: 8, shadowOffset: { width: 0, height: 2 },
          opacity: pressed ? 0.85 : 1, transform: [{ scale: pressed ? 0.94 : 1 }],
        }]}
      >
        <AppIcon name="camera-outline" size={20} color={colors.teal} />
      </Pressable>
    </Animated.View>}
    {styleMenuOpen && !expanded && <Animated.View style={{ position: 'absolute', right: 16, bottom: expandedHeight + 160, width: Math.min(width - 32, 272), padding: 14, borderRadius: 20, backgroundColor: colors.white, borderWidth: 1, borderColor: colors.line, elevation: 10, shadowColor: colors.ink, shadowOpacity: 0.14, shadowRadius: 18, shadowOffset: { width: 0, height: 6 }, transform: [{ translateY }] }}>
      <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginBottom: 12 }}>
        <Text style={{ color: colors.ink, fontSize: 14, fontWeight: '800', letterSpacing: -0.2 }}>{t('Map style', 'Tampilan peta')}</Text>
        <Pressable accessibilityRole="button" onPress={() => setStyleMenuOpen(false)} hitSlop={8}>
          <AppIcon name="close" size={16} color={colors.muted} />
        </Pressable>
      </View>
      <View style={{ flexDirection: 'row', gap: 8 }}>
        {([
          { id: 'liberty', label: t('Standard', 'Standar'), bg: '#F4F1E8', road: '#F6C270', water: '#A5D8F3' },
          { id: 'bright', label: t('Bright', 'Cerah'), bg: '#F8F9FA', road: '#FFFFFF', water: '#90CAF9' },
          { id: 'positron', label: t('Minimal', 'Minimalis'), bg: '#ECEFF1', road: '#FFFFFF', water: '#CFD8DC' },
          { id: 'dark', label: t('Dark', 'Gelap'), bg: '#1D2228', road: '#343D46', water: '#11161C' },
        ] as const).map(item => {
          const active = mapStyle === item.id;
          return <Pressable
            key={item.id}
            accessibilityRole="button"
            accessibilityState={{ selected: active }}
            onPress={() => { setMapStyle(item.id); setStyleMenuOpen(false); }}
            style={({ pressed }) => [{ flex: 1, alignItems: 'center', gap: 6, opacity: pressed ? 0.75 : 1 }]}
          >
            <View style={{ width: '100%', height: 50, borderRadius: 12, backgroundColor: item.bg, borderWidth: active ? 2.5 : 1, borderColor: active ? colors.teal : colors.line, overflow: 'hidden', justifyContent: 'center', alignItems: 'center' }}>
              <View style={{ position: 'absolute', left: -8, right: -8, height: 6, backgroundColor: item.road, transform: [{ rotate: '-18deg' }] }} />
              <View style={{ position: 'absolute', bottom: 0, right: 0, width: 22, height: 18, borderTopLeftRadius: 10, backgroundColor: item.water }} />
              {active && <View style={{ width: 20, height: 20, borderRadius: 10, backgroundColor: colors.teal, alignItems: 'center', justifyContent: 'center' }}><AppIcon name="checkmark" size={12} color={colors.white} /></View>}
            </View>
            <Text numberOfLines={1} style={{ color: active ? colors.teal : colors.secondary, fontSize: 12, fontWeight: active ? '700' : '600' }}>{item.label}</Text>
          </Pressable>;
        })}
      </View>
    </Animated.View>}
    {quickChatOpen && !expanded && <Animated.View style={{
      position: 'absolute', left: 16, right: 16, bottom: expandedHeight + 66,
      zIndex: 30,
      paddingHorizontal: 10, paddingTop: 10, paddingBottom: 11, borderRadius: 20,
      backgroundColor: 'rgba(255,255,255,0.98)', borderWidth: 1, borderColor: '#E2E8E5',
      elevation: 16, shadowColor: colors.ink, shadowOpacity: 0.18, shadowRadius: 18, shadowOffset: { width: 0, height: 6 },
      transform: [{ translateY }],
    }}>
      <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingHorizontal: 4, marginBottom: 8 }}>
        <Text style={{ color: '#0E5A4F', fontSize: 12, fontWeight: '800' }}>{t('Quick message', 'Kirim Cepat')}</Text>
        <Pressable accessibilityRole="button" onPress={() => setQuickChatOpen(false)} hitSlop={8}>
          <AppIcon name="close" size={16} color={colors.muted} />
        </Pressable>
      </View>
      <View style={{ flexDirection: 'row', gap: 6 }}>
        {([
          { icon: 'safe' as DoodleName, label: 'Aku aman', message: 'CHECKIN: Aku aman bub' },
          { icon: 'love' as DoodleName, label: 'Sayang\nkamu', message: 'Sayang kamu!' },
          { icon: 'careful' as DoodleName, label: 'Hati-hati', message: 'Hati-hati ya!' },
          { icon: 'otw' as DoodleName, label: 'Aku otw', message: 'Aku otw!' },
          { icon: 'call' as DoodleName, label: 'Telepon', message: 'Telepon aku ya!' },
        ]).map(item => (
          <Pressable
            key={item.icon}
            accessibilityRole="button"
            onPress={() => {
              setQuickChatOpen(false);
              Vibration.vibrate(item.icon === 'love' ? [0, 70, 90, 110] : 30);
              props.onSendPing(item.message);
              showReaction(item.message);
            }}
            style={({ pressed }) => [{
              flex: 1, alignItems: 'center', justifyContent: 'center', gap: 5,
              paddingVertical: 9, paddingHorizontal: 3, borderRadius: 14,
              backgroundColor: pressed ? '#E3F3EE' : '#F6FAF8',
              borderWidth: 1, borderColor: '#E1EEEA',
            }]}
          >
            <DoodleIcon name={item.icon} size={26} />
            <Text numberOfLines={2} style={{ color: colors.ink, fontSize: 10, fontWeight: '800', textAlign: 'center', lineHeight: 12 }}>{item.label}</Text>
          </Pressable>
        ))}
      </View>
    </Animated.View>}
    {!expanded && !quickChatOpen && <Animated.View style={{ position: 'absolute', right: 16, bottom: expandedHeight + 14, gap: 10, alignItems: 'center', transform: [{ translateY }] }}>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={t('SOS Emergency Alert', 'Peringatan Darurat SOS')}
        onPress={() => setSosOpen(true)}
        style={({ pressed }) => [{
          width: 44, height: 44, borderRadius: 14,
          backgroundColor: colors.white, borderWidth: 1, borderColor: '#F0C7C1',
          alignItems: 'center', justifyContent: 'center', gap: 1,
          elevation: 3, shadowColor: '#191816', shadowOpacity: 0.08, shadowRadius: 8, shadowOffset: { width: 0, height: 2 },
          opacity: pressed ? 0.82 : 1, transform: [{ scale: pressed ? 0.95 : 1 }],
        }]}
      >
        <AppIcon name="warning" size={15} color={colors.coral} />
        <Text style={{ color: colors.coral, fontSize: 9.5, fontWeight: '900', letterSpacing: 0.3 }}>SOS</Text>
      </Pressable>
      <View style={{
        width: 44, borderRadius: 14, backgroundColor: colors.white,
        borderWidth: 1, borderColor: colors.line,
        overflow: 'hidden',
        elevation: 3, shadowColor: '#191816', shadowOpacity: 0.08, shadowRadius: 8, shadowOffset: { width: 0, height: 2 },
      }}>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={t('Center location; double tap to show everyone', 'Pusatkan lokasi; ketuk dua kali untuk melihat semua anggota')}
          onPress={onCenterPress}
          style={({ pressed }) => [{ height: 44, alignItems: 'center', justifyContent: 'center' }, pressed && { backgroundColor: colors.soft }]}
        >
          <AppIcon name="locate" size={19} color={colors.teal} />
        </Pressable>
        <View style={{ height: 1, backgroundColor: colors.line, marginHorizontal: 8 }} />
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={t('Choose map style', 'Pilih gaya peta')}
          accessibilityState={{ expanded: styleMenuOpen }}
          onPress={() => setStyleMenuOpen(current => !current)}
          style={({ pressed }) => [{ height: 44, alignItems: 'center', justifyContent: 'center' }, pressed && { backgroundColor: colors.soft }]}
        >
          <AppIcon name="layers-outline" size={19} color={styleMenuOpen ? colors.teal : colors.ink} />
        </Pressable>
        <View style={{ height: 1, backgroundColor: colors.line, marginHorizontal: 8 }} />
        <Pressable
          accessibilityRole="button"
          accessibilityLabel="Add place"
          onPress={() => { props.onStartPlace(); openTab('places'); moveSheet('full'); }}
          style={({ pressed }) => [{ height: 44, alignItems: 'center', justifyContent: 'center' }, pressed && { backgroundColor: colors.soft }]}
        >
          <AppIcon name="add" size={21} color={colors.ink} />
        </Pressable>
      </View>
    </Animated.View>}

    <Animated.View style={{ position: 'absolute', left: 0, right: 0, bottom: 0, height: expandedHeight, transform: [{ translateY }], backgroundColor: theme.canvas, borderTopLeftRadius: 28, borderTopRightRadius: 28, elevation: 14, shadowColor: '#111315', shadowOpacity: 0.14, shadowRadius: 20, shadowOffset: { width: 0, height: -4 }, overflow: 'hidden' }}>
      <IndeterminateBar active={props.busy} color={theme.teal} />
      {minimized ? <View {...pan.panHandlers} accessible accessibilityRole="adjustable" accessibilityLabel="Panel informasi, geser naik atau turun" style={{ height: 92, backgroundColor: theme.canvas, paddingHorizontal: 20, alignItems: 'center' }}>
        <View style={{ width: 40, height: 4, borderRadius: 2, backgroundColor: theme.lineStrong, marginTop: 10 }} />
        <Text numberOfLines={1} style={{ alignSelf: 'flex-start', color: theme.ink, fontSize: 22, fontWeight: '800', letterSpacing: -0.6, marginTop: 12 }}>{tab === 'people' ? props.group.name : tab === 'routes' ? t('Routes', 'Rute') : tab === 'places' ? t('Places', 'Tempat') : t('Account', 'Akun')}</Text>
      </View> : <>
        <View {...pan.panHandlers} accessible accessibilityRole="adjustable" accessibilityLabel="Panel informasi, geser naik atau turun" style={{ height: 24, alignItems: 'center', justifyContent: 'center', backgroundColor: theme.canvas }}><View style={{ width: 40, height: 4, borderRadius: 2, backgroundColor: theme.lineStrong }} /></View>
        <View style={styles.flex}><PremiumSheet {...props} tab={tab} bottomPadding={(expanded ? 28 : maxTranslate + 24) + tabBarHeight} onManageGroups={openGroupForm} onMemberSelect={focusMember} onSendPing={message => { props.onSendPing(message); if (!message.startsWith('SOS:')) showReaction(message); }} onRouteChange={userId => { props.onRouteChange(userId); openTab('routes'); }} /></View>
      </>}
    </Animated.View>

    {reaction && <Animated.View pointerEvents="none" style={{ position: 'absolute', top: 72, alignSelf: 'center', maxWidth: '86%', flexDirection: 'row', alignItems: 'center', gap: 10, paddingLeft: 10, paddingRight: 16, paddingVertical: 10, borderRadius: 14, backgroundColor: colors.white, borderWidth: 1, borderColor: colors.line, elevation: 10, shadowColor: '#191816', shadowOpacity: 0.12, shadowRadius: 14, shadowOffset: { width: 0, height: 4 }, opacity: reactionOpacity, transform: [{ translateY: reactionSlide }, { scale: reactionScale }] }}>
      {reaction.senderId && props.avatars[reaction.senderId]
        ? <Image source={{ uri: props.avatars[reaction.senderId] }} style={{ width: 32, height: 32, borderRadius: 16 }} />
        : <View style={{ width: 32, height: 32, borderRadius: 10, backgroundColor: reaction.color === colors.coral ? colors.coralSoft : colors.mint, alignItems: 'center', justifyContent: 'center' }}><AppIcon name={reaction.icon} size={16} color={reaction.color} /></View>}
      <View style={{ flexShrink: 1 }}>
        <Text numberOfLines={1} style={{ color: colors.ink, fontSize: 13.5, fontWeight: '700' }}>
          {reaction.senderId ? (props.members.find(member => member.user_id === reaction.senderId)?.nickname || t('Member', 'Anggota')) : t('Sent', 'Terkirim')} · <Text style={{ fontWeight: '500', color: colors.secondary }}>{reaction.message}</Text>
        </Text>
      </View>
    </Animated.View>}

    <View style={{ position: 'absolute', left: 0, right: 0, bottom: 0, height: tabBarHeight, backgroundColor: theme.white, borderTopWidth: StyleSheet.hairlineWidth, borderTopColor: theme.line, paddingBottom: insets.bottom, flexDirection: 'row', paddingHorizontal: 12 }}>
        {tabs.map(item => {
          const active = tab === item.key;
          const label = item.key === 'people' ? t('Map', 'Peta') : item.key === 'routes' ? t('History', 'Riwayat') : item.key === 'places' ? t('Places', 'Tempat') : t('Profile', 'Profil');
          return <DockTab key={item.key} active={active} onPress={() => openTab(item.key)} accessibilityLabel={label}>
            <AppIcon name={active ? item.activeIcon : item.icon} color={active ? theme.teal : theme.muted} size={22} />
            <Text style={{ color: active ? theme.teal : theme.muted, fontSize: 11.5, fontWeight: active ? '700' : '500' }}>
              {label}
            </Text>
          </DockTab>;
        })}
    </View>

    {settingsOpen && <View style={StyleSheet.absoluteFill}>
      <Pressable accessibilityRole="button" accessibilityLabel={t('Close settings', 'Tutup setelan')} onPress={closeSettings} style={[StyleSheet.absoluteFill, { backgroundColor: 'rgba(17,19,21,0.38)' }]} />
      <Animated.View style={{ position: 'absolute', top: 0, bottom: 0, left: 0, width: drawerWidth, backgroundColor: theme.canvas, paddingTop: insets.top + 24, paddingBottom: insets.bottom, transform: [{ translateX: drawerX }], elevation: 20, shadowColor: colors.ink, shadowOpacity: 0.2, shadowRadius: 18, shadowOffset: { width: 4, height: 0 } }}>
        <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={{ paddingHorizontal: 16, paddingBottom: 28 }}>
          <AccountPanel {...props} tab="settings" onCloseSettings={closeSettings} onManageGroups={openGroupForm} onMemberSelect={focusMember} />
        </ScrollView>
      </Animated.View>
    </View>}

    <GroupPicker visible={groupMenu} groups={props.groups} selectedId={props.group.id} busy={props.busy} members={props.members} avatars={props.avatars} onClose={() => setGroupMenu(false)} onSelect={group => { props.onSelectGroup(group); setGroupMenu(false); }} onCreate={() => openGroupForm('create')} onJoin={() => openGroupForm('join')} />
    {notificationsOpen && <NotificationCenter members={props.members} avatars={props.avatars} places={props.places} events={props.events} pings={props.pings} onClose={() => setNotificationsOpen(false)} />}
    <SosCountdown visible={sosOpen} onCancel={() => setSosOpen(false)} onSend={() => { setSosOpen(false); props.onSendPing('SOS: Butuh bantuan sekarang!'); }} />
    <GpsCameraModal visible={cameraOpen} userId={props.userId} onClose={() => setCameraOpen(false)} />
    <GroupFormScreen mode={groupFormMode} nickname={props.nickname} groupName={props.groupName} inviteCode={props.inviteCode} busy={props.busy} onClose={() => setGroupFormMode(null)} onNicknameChange={props.onNicknameChange} onGroupNameChange={props.onGroupNameChange} onInviteCodeChange={props.onInviteCodeChange} onSubmit={props.onChangeGroup} />

    <Modal visible={inviteOpen} transparent animationType="slide" onRequestClose={() => setInviteOpen(false)}>
      <View style={{ flex: 1, justifyContent: 'flex-end', backgroundColor: 'rgba(17,19,21,0.42)' }}>
        <Pressable style={StyleSheet.absoluteFill} onPress={() => setInviteOpen(false)} />
        <View style={{ backgroundColor: colors.white, borderTopLeftRadius: 26, borderTopRightRadius: 26, paddingHorizontal: 20, paddingTop: 10, paddingBottom: Math.max(insets.bottom + 18, 28), gap: 16 }}>
          <View style={{ width: 40, height: 4, borderRadius: 2, backgroundColor: colors.lineStrong, alignSelf: 'center' }} />
          <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }}>
            <Text style={{ color: colors.ink, fontSize: 19, fontWeight: '800', letterSpacing: -0.4 }}>{t('Invite member', 'Undang anggota')}</Text>
            <Pressable accessibilityRole="button" onPress={() => setInviteOpen(false)} style={{ width: 34, height: 34, borderRadius: 17, alignItems: 'center', justifyContent: 'center' }}>
              <AppIcon name="close" size={20} color={colors.ink} />
            </Pressable>
          </View>

          <View style={{ alignItems: 'center', gap: 10 }}>
            <Image source={require('../assets/soulmaps-mascot-invite.png')} style={{ width: 190, height: 132 }} resizeMode="contain" />
            <Text style={{ color: colors.secondary, fontSize: 14, textAlign: 'center', lineHeight: 20, maxWidth: 260 }}>
              {t('Share this code with people you trust.', 'Bagikan kode ini dengan orang yang kamu percaya.')}
            </Text>
          </View>

          <View style={{ flexDirection: 'row', alignItems: 'center', backgroundColor: colors.mint, borderRadius: 16, paddingHorizontal: 16, paddingVertical: 14 }}>
            <View style={{ flex: 1, gap: 4 }}>
              <View style={{ alignSelf: 'flex-start', paddingHorizontal: 8, paddingVertical: 2, borderRadius: 999, backgroundColor: '#D4F0EC' }}>
                <Text style={{ color: colors.teal, fontSize: 11, fontWeight: '700' }}>{t('Invite code', 'Kode undangan')}</Text>
              </View>
              <Text selectable style={{ color: colors.ink, fontSize: 23, fontWeight: '800', letterSpacing: 1.4, fontVariant: ['tabular-nums'] }}>{props.group.invite_code}</Text>
            </View>
            <View style={{ width: 1, height: 34, backgroundColor: '#C4E4DF', marginHorizontal: 12 }} />
            <Pressable
              accessibilityRole="button"
              onPress={async () => { await Clipboard.setStringAsync(props.group.invite_code); setInviteCopied(true); setTimeout(() => setInviteCopied(false), 1800); }}
              style={({ pressed }) => [{ width: 40, height: 40, borderRadius: 12, alignItems: 'center', justifyContent: 'center', opacity: pressed ? 0.65 : 1 }]}
            >
              <AppIcon name={inviteCopied ? 'checkmark' : 'copy-outline'} size={22} color={colors.teal} />
            </Pressable>
          </View>

          <View style={{ gap: 10 }}>
            <Pressable
              accessibilityRole="button"
              onPress={async () => { await Clipboard.setStringAsync(props.group.invite_code); setInviteCopied(true); setTimeout(() => setInviteCopied(false), 1800); }}
              style={({ pressed }) => [{ minHeight: 48, borderRadius: 12, backgroundColor: colors.teal, alignItems: 'center', justifyContent: 'center', opacity: pressed ? 0.85 : 1 }]}
            >
              <Text style={{ color: colors.pureWhite, fontSize: 15, fontWeight: '700' }}>{inviteCopied ? t('Code copied', 'Kode disalin') : t('Copy code', 'Salin kode')}</Text>
            </Pressable>
            <Pressable
              accessibilityRole="button"
              onPress={() => Share.share({ message: `Gabung lingkaran "${props.group.name}" di Soulmaps pakai kode: ${props.group.invite_code}` }).catch(() => {})}
              style={({ pressed }) => [{ minHeight: 48, borderRadius: 12, backgroundColor: pressed ? colors.mint : colors.white, borderWidth: 1.5, borderColor: colors.teal, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 8 }]}
            >
              <AppIcon name="share-social-outline" size={18} color={colors.teal} />
              <Text style={{ color: colors.ink, fontSize: 15, fontWeight: '700' }}>{t('Share invite', 'Bagikan undangan')}</Text>
            </Pressable>
          </View>
        </View>
      </View>
    </Modal>
    <ToastPop message={inviteCopied ? t('Invite code copied!', 'Kode undangan disalin!') : null} />
  </View>;
}
