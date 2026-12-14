import { useEffect, useMemo, useRef, useState, type RefObject } from 'react';
import { Animated, Image, PanResponder, Pressable, StyleSheet, Text, useWindowDimensions, View } from 'react-native';
import type { Group, Journey, Member, Ping, Place, PlaceEvent, Position, RoutePoint } from './types';
import { PremiumSheet, type SheetTab } from './sheet/PremiumSheet';
import { GroupPicker } from './GroupPicker';
import { GroupFormScreen } from './GroupFormScreen';
import { colors, styles } from './styles';
import { AppIcon, type IconName } from './AppIcon';
import { stayLabel } from '../lib/stayDuration';
import { LeafletMap, type LeafletMapRef } from './LeafletMap';
import { useAppDialog } from './AppDialog';
import { useLanguage } from '../lib/i18n';
import { SosCountdown } from './SosCountdown';

type Props = {
  group: Group; groups: Group[]; userId: string; members: Member[]; avatars: Record<string, string>; phones: Record<string, string>;
  positions: Position[]; stays: Record<string, string>; journeys: Record<string, Journey>; places: Place[]; events: PlaceEvent[]; pings: Ping[]; route: RoutePoint[]; routeUser: string | null;
  draftPlace: { latitude: number; longitude: number } | null; placeName: string; placeRadius: number; sharing: boolean;
  backgroundSharing: boolean; localAlerts: boolean; pushEnabled: boolean; pushAvailable: boolean; busy: boolean; mapRef: RefObject<LeafletMapRef | null>;
  onRotateCode: () => void; onLeaveGroup: () => void; onSharingChange: (value: boolean) => void;
  onLocalAlertsChange: (value: boolean) => void; onPushChange: (value: boolean) => void;
  onDraftPlaceChange: (value: { latitude: number; longitude: number }) => void;
  onStartPlace: () => void;
  onPlaceNameChange: (value: string) => void; onPlaceRadiusChange: (value: number) => void; onSavePlace: () => void; onUpdatePlace: (place: Place, name: string, radius: number) => Promise<boolean>; onRemovePlace: (place: Place) => void;
  onRouteChange: (userId: string) => void; onSignOut: () => void;
  nickname: string; groupName: string; inviteCode: string;
  onNicknameChange: (value: string) => void; onGroupNameChange: (value: string) => void;
  onInviteCodeChange: (value: string) => void; onChangeGroup: (create: boolean) => void;
  onSelectGroup: (group: Group) => void;
  profileEmail: string; onChangeAvatar: () => void; onRenameMember: (name: string) => void; onSaveContactPhone: (value: string) => void;
  onRenameGroup: (name: string) => void; onDeleteGroup: () => void; onTestLocalNotification: () => void; onSendPing: (message: string) => void;
};

const TAB_BAR_HEIGHT = 74;
const reactionBurst = [
  { x: -125, y: -125, size: 66 }, { x: -35, y: -205, size: 100 },
  { x: 105, y: -115, size: 62 }, { x: -108, y: 28, size: 52 },
  { x: 58, y: 28, size: 88 }, { x: -20, y: -12, size: 76 },
  { x: 130, y: 110, size: 42 }, { x: -150, y: 120, size: 34 },
];

const tabs: { key: SheetTab; icon: IconName; activeIcon: IconName; label: string }[] = [
  { key: 'people', icon: 'people-outline', activeIcon: 'people', label: 'Circle' },
  { key: 'routes', icon: 'navigate-outline', activeIcon: 'navigate-outline', label: 'Routes' },
  { key: 'places', icon: 'location-outline', activeIcon: 'location', label: 'Places' },
  { key: 'account', icon: 'settings-outline', activeIcon: 'settings', label: 'Settings' },
];

function FloatingButton({ icon, label, onPress, color, bg, borderColor }: { icon: IconName; label: string; onPress: () => void; color?: string; bg?: string; borderColor?: string }) {
  return <Pressable
    accessibilityRole="button"
    accessibilityLabel={label}
    onPress={onPress}
    style={({ pressed }) => [{
      width: 46, height: 46, borderRadius: 18,
      backgroundColor: bg || '#FFFFFF',
      borderWidth: 1, borderColor: borderColor || colors.line,
      alignItems: 'center', justifyContent: 'center',
      elevation: 2,
    }, pressed && { opacity: 0.8, transform: [{ scale: 0.96 }] }]}
  ><AppIcon name={icon} size={20} color={color || colors.deep} /></Pressable>;
}

export function GroupDetail(props: Props) {
  const showDialog = useAppDialog();
  const { t } = useLanguage();
  const { height } = useWindowDimensions();
  const [tab, setTab] = useState<SheetTab>('people');
  const [expanded, setExpanded] = useState(false);
  const [minimized, setMinimized] = useState(false);
  const [satellite, setSatellite] = useState(false);
  const [groupMenu, setGroupMenu] = useState(false);
  const [groupFormMode, setGroupFormMode] = useState<'create' | 'join' | null>(null);
  const [sosOpen, setSosOpen] = useState(false);
  const [reaction, setReaction] = useState<{ kind: 'love' | 'safe' | 'way' | 'call' | 'note'; emoji: string; message: string; senderId?: string } | null>(null);
  const reactionFlight = useRef(new Animated.Value(0)).current;
  const reactionOpacity = useRef(new Animated.Value(0)).current;
  const lastSeenPing = useRef<number | null>(null);
  const reactionTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const centerTapTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const showReaction = (message: string, senderId?: string) => {
    const isLove = message.includes('Sayang') || message.includes('Love');
    const isSafe = message.includes('Hati-hati') || message.includes('Safe');
    const kind = isLove ? 'love' : isSafe ? 'safe' : message.includes('sana') ? 'way' : message.includes('Telepon') || message.includes('Call') ? 'call' : 'note';
    setReaction({ kind, emoji: kind === 'love' ? '❤️' : kind === 'safe' ? '🛡️' : kind === 'way' ? '🚗' : kind === 'call' ? '📞' : '💬', message, senderId });
    props.mapRef.current?.playReactionSound(kind);
    if (reactionTimer.current) clearTimeout(reactionTimer.current);
    reactionFlight.setValue(0);
    reactionOpacity.setValue(0);
    Animated.parallel([
      Animated.timing(reactionFlight, { toValue: 1, duration: 1550, useNativeDriver: true }),
      Animated.timing(reactionOpacity, { toValue: 1, duration: 210, useNativeDriver: true }),
    ]).start();
    reactionTimer.current = setTimeout(() => Animated.timing(reactionOpacity, { toValue: 0, duration: 350, useNativeDriver: true }).start(() => setReaction(null)), 1550);
  };
  useEffect(() => {
    const latest = props.pings[0];
    if (!latest) return;
    if (lastSeenPing.current !== null && latest.id > lastSeenPing.current && latest.user_id !== props.userId && !latest.message.startsWith('SOS:')) showReaction(latest.message, latest.user_id);
    lastSeenPing.current = latest.id;
  }, [props.pings, props.userId]);
  useEffect(() => () => { if (reactionTimer.current) clearTimeout(reactionTimer.current); if (centerTapTimer.current) clearTimeout(centerTapTimer.current); }, []);
  useEffect(() => { setGroupMenu(false); setGroupFormMode(null); }, [props.group.id]);

  const collapsedHeight = Math.min(height * 0.52, 390);
  const expandedHeight = Math.min(height * 0.87, 760);
  const maxTranslate = Math.max(0, expandedHeight - collapsedHeight);
  const peekTranslate = Math.max(maxTranslate, expandedHeight - TAB_BAR_HEIGHT - 112);

  // 0 = expanded, maxTranslate = collapsed (runs 100% on native UI thread via translateY)
  const translateY = useRef(new Animated.Value(maxTranslate)).current;
  const currentTranslate = useRef(maxTranslate);
  const dragStart = useRef(maxTranslate);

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
    setMinimized(level === 'peek');
    Animated.spring(translateY, {
      toValue: level === 'full' ? 0 : level === 'peek' ? peekTranslate : maxTranslate,
      useNativeDriver: true,
      damping: 24,
      stiffness: 240,
      mass: 0.85,
    }).start();
  };

  const pan = useMemo(() => PanResponder.create({
    onStartShouldSetPanResponder: () => true,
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

  const openTab = (next: SheetTab) => { setTab(next); moveSheet('half'); };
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
    moveSheet('peek');
  };

  const markers = useMemo(() => props.positions.map(point => {
    const member = props.members.find(person => person.user_id === point.user_id);
    const fresh = Date.now() - Date.parse(point.updated_at) < 5 * 60_000;
    const speed = point.speed_kmh ?? props.journeys[point.user_id]?.speedKmh ?? 0;
    const elapsed = Math.max(0, Math.floor((Date.now() - Date.parse(point.updated_at)) / 60_000));
    const label = fresh
      ? (speed >= 15 ? `${t('Driving', 'Berkendara')} · ${speed} km/h` : speed >= 3 ? `${t('Moving', 'Bergerak')} · ${speed} km/h` : stayLabel(props.stays[point.user_id] || point.updated_at))
      : Number.isFinite(elapsed) ? `${t('Updated', 'Diperbarui')} ${elapsed}m ${t('ago', 'lalu')}` : null;
    return {
      id: point.user_id,
      latitude: point.latitude,
      longitude: point.longitude,
      nickname: member?.nickname || '?',
      photo: props.avatars[point.user_id],
      label,
      batteryPct: typeof point.battery_pct === 'number' ? point.battery_pct : null,
      batteryCharging: Boolean(point.battery_charging),
      accent: colors.teal,
    };
  }), [props.positions, props.members, props.avatars, props.stays, props.journeys, t]);

  const latestDayRoute = useMemo(() => {
    if (tab !== 'routes' || !props.route.length) return [];
    const last = new Date(props.route[props.route.length - 1].recorded_at);
    const key = `${last.getFullYear()}-${last.getMonth()}-${last.getDate()}`;
    return props.route.filter(p => {
      const d = new Date(p.recorded_at);
      return `${d.getFullYear()}-${d.getMonth()}-${d.getDate()}` === key;
    });
  }, [tab, props.route]);

  return <View style={[styles.flex, { backgroundColor: '#FAFAF7' }]}>
    <LeafletMap
      key={props.group.id}
      ref={props.mapRef}
      satellite={satellite}
      style={StyleSheet.absoluteFill}
      initialRegion={{ latitude: ownPosition?.latitude || props.positions[0]?.latitude || -6.2, longitude: ownPosition?.longitude || props.positions[0]?.longitude || 106.8, latitudeDelta: 0.08, longitudeDelta: 0.08 }}
      markers={markers}
      circles={tab === 'places' ? props.places : []}
      showPlaceLabels={false}
      draftPlace={null}
      route={latestDayRoute}
      matchRoads={tab === 'routes'}
    />

    <><View style={{ position: 'absolute', top: 14, left: 16 }}>
      <FloatingButton icon="settings-outline" label="Settings" onPress={() => openTab('account')} />
    </View>
    <Pressable
      accessibilityRole="button"
      onPress={() => setGroupMenu(true)}
      style={({ pressed }) => [{
        position: 'absolute', top: 14, left: 74, right: 74, height: 46,
        backgroundColor: '#FFFFFF', borderRadius: 20,
        borderWidth: 1, borderColor: colors.line,
        paddingLeft: 8, paddingRight: 13,
        flexDirection: 'row', alignItems: 'center', gap: 9,
        elevation: 2,
      }, pressed && { opacity: 0.86 }]}
    >
      {props.members.length > 0 && <View style={{ flexDirection: 'row', alignItems: 'center' }}>
        {props.members.slice(0, 3).map((member, index) => {
          const uri = props.avatars[member.user_id];
          return <View key={member.user_id} style={{ width: 28, height: 28, borderRadius: 14, marginLeft: index ? -9 : 0, borderWidth: 2, borderColor: colors.white, backgroundColor: colors.mint, alignItems: 'center', justifyContent: 'center', overflow: 'hidden' }}>
            {uri ? <Image source={{ uri }} fadeDuration={0} style={{ width: 28, height: 28 }} /> : <Text style={{ color: colors.deep, fontSize: 10, fontWeight: '900' }}>{member.nickname.slice(0, 1).toUpperCase()}</Text>}
          </View>;
        })}
      </View>}
      <Text numberOfLines={1} style={[styles.member, { flex: 1, fontSize: 14.5, fontWeight: '700', letterSpacing: -0.2 }]}>{props.group.name}</Text>
      <AppIcon name="chevron-down" size={16} color={colors.muted} />
    </Pressable>
    <View style={{ position: 'absolute', top: 14, right: 16 }}>
      <FloatingButton icon="person-add-outline" label="Invite member" onPress={() => showDialog({ title: t('Invite to circle', 'Undang ke grup'), message: t(`Share code ${props.group.invite_code} with someone you trust.`, `Bagikan kode ${props.group.invite_code} ke orang yang kamu percaya.`), tone: 'info' })} />
    </View></>

    {!expanded && <Animated.View style={{ position: 'absolute', left: 16, bottom: expandedHeight + 14, transform: [{ translateY }] }}>
      <Pressable accessibilityRole="button" accessibilityLabel={t('SOS Emergency Alert', 'Peringatan Darurat SOS')} onPress={() => setSosOpen(true)} style={({ pressed }) => [{ minHeight: 44, flexDirection: 'row', alignItems: 'center', gap: 7, paddingHorizontal: 14, borderRadius: 18, backgroundColor: colors.white, borderWidth: 1, borderColor: colors.line, elevation: 2, opacity: pressed ? 0.72 : 1 }]}>
        <AppIcon name="warning" size={18} color={colors.coral} />
        <Text style={{ color: colors.deep, fontSize: 12, fontWeight: '900' }}>SOS</Text>
      </Pressable>
    </Animated.View>}
    {!expanded && <Animated.View style={{ position: 'absolute', right: 16, bottom: expandedHeight + 14, gap: 10, alignItems: 'center', transform: [{ translateY }] }}>
      <View style={{
        width: 44, borderRadius: 18, backgroundColor: '#FFFFFF',
        borderWidth: 1, borderColor: colors.line, overflow: 'hidden',
        elevation: 2,
      }}>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={t('Center location; double tap to show everyone', 'Pusatkan lokasi; ketuk dua kali untuk melihat semua anggota')}
          onPress={onCenterPress}
          style={({ pressed }) => [{ height: 44, alignItems: 'center', justifyContent: 'center' }, pressed && { backgroundColor: '#EDF4F2' }]}
        >
          <AppIcon name="locate" size={20} color={colors.deep} />
        </Pressable>
        <View style={{ height: 1, backgroundColor: colors.line, marginHorizontal: 9 }} />
        <Pressable
          accessibilityRole="button"
          accessibilityLabel="Toggle map style"
          onPress={() => setSatellite(current => !current)}
          style={({ pressed }) => [{ height: 44, alignItems: 'center', justifyContent: 'center' }, pressed && { backgroundColor: '#EDF4F2' }]}
        >
          <AppIcon name={satellite ? 'map-outline' : 'layers-outline'} size={20} color={satellite ? colors.teal : colors.deep} />
        </Pressable>
        <View style={{ height: 1, backgroundColor: colors.line, marginHorizontal: 9 }} />
        <Pressable
          accessibilityRole="button"
          accessibilityLabel="Add place"
          onPress={() => { props.onStartPlace(); openTab('places'); moveSheet('full'); }}
          style={({ pressed }) => [{ height: 44, alignItems: 'center', justifyContent: 'center' }, pressed && { backgroundColor: '#EDF4F2' }]}
        >
          <AppIcon name="add" size={22} color={colors.deep} />
        </Pressable>
      </View>
    </Animated.View>}

    <Animated.View style={{ position: 'absolute', left: 0, right: 0, bottom: TAB_BAR_HEIGHT, height: expandedHeight - TAB_BAR_HEIGHT, transform: [{ translateY }], backgroundColor: '#FAFAF7', borderTopLeftRadius: 22, borderTopRightRadius: 22, borderTopWidth: 1, borderColor: colors.line, elevation: 8, overflow: 'hidden' }}>
      {minimized ? <View {...pan.panHandlers} accessible accessibilityRole="adjustable" accessibilityLabel="Panel informasi, geser naik atau turun" style={{ height: 112, backgroundColor: '#FAFAF7', paddingHorizontal: 20, alignItems: 'center' }}>
        <View style={{ width: 38, height: 4, borderRadius: 4, backgroundColor: '#C4D3D0', marginTop: 11 }} />
        <Text style={{ alignSelf: 'flex-start', color: colors.teal, fontSize: 10, fontWeight: '900', letterSpacing: 1.3, marginTop: 16 }}>{tab === 'people' ? t('YOUR CIRCLE', 'LINGKARANMU') : tab === 'routes' ? t('ROUTE HISTORY', 'RIWAYAT RUTE') : tab === 'places' ? t('IMPORTANT PLACES', 'TEMPAT PENTING') : t('YOUR ACCOUNT', 'AKUNMU')}</Text>
        <Text numberOfLines={1} style={{ alignSelf: 'flex-start', color: colors.ink, fontSize: 22, fontWeight: '900', marginTop: 3 }}>{tab === 'people' ? props.group.name : tab === 'routes' ? t('Routes', 'Rute') : tab === 'places' ? t('Places', 'Tempat') : t('Account', 'Akun')}</Text>
      </View> : <>
        <View {...pan.panHandlers} accessible accessibilityRole="adjustable" accessibilityLabel="Panel informasi, geser naik atau turun" style={{ height: 26, alignItems: 'center', justifyContent: 'center', backgroundColor: '#FAFAF7' }}><View style={{ width: 38, height: 4, borderRadius: 4, backgroundColor: '#C4D3D0' }} /></View>
        <View style={styles.flex}><PremiumSheet {...props} tab={tab} bottomPadding={expanded ? 28 : maxTranslate + 24} onManageGroups={openGroupForm} onMemberSelect={focusMember} onSendPing={message => { props.onSendPing(message); if (!message.startsWith('SOS:')) showReaction(message); }} onRouteChange={userId => { props.onRouteChange(userId); openTab('routes'); }} /></View>
      </>}
    </Animated.View>

    {reaction && <View pointerEvents="none" style={StyleSheet.absoluteFill}>
      {reactionBurst.slice(0, reaction.kind === 'love' ? 8 : 5).map((item, index) => <Animated.Text key={index} style={{ position: 'absolute', left: '50%', top: '39%', fontSize: item.size, opacity: reactionOpacity, transform: [
        { translateX: item.x - item.size / 2 },
        { translateY: reactionFlight.interpolate({ inputRange: [0, 1], outputRange: [45, item.y] }) },
        { scale: reactionFlight.interpolate({ inputRange: [0, 0.25, 1], outputRange: [0.25, 1.15, 0.95] }) },
      ] }}>{reaction.emoji}</Animated.Text>)}
    </View>}
    {reaction?.senderId && <Animated.View pointerEvents="none" style={{ position: 'absolute', top: 68, left: 18, right: 18, flexDirection: 'row', alignItems: 'center', gap: 10, padding: 10, borderRadius: 17, backgroundColor: colors.white, elevation: 12, shadowColor: '#062D30', shadowOpacity: 0.15, shadowRadius: 12, opacity: reactionOpacity }}>
      {props.avatars[reaction.senderId] ? <Image source={{ uri: props.avatars[reaction.senderId] }} style={{ width: 38, height: 38, borderRadius: 19 }} /> : <View style={{ width: 38, height: 38, borderRadius: 19, backgroundColor: colors.mint, alignItems: 'center', justifyContent: 'center' }}><AppIcon name="person" size={19} color={colors.deep} /></View>}
      <View style={{ flex: 1 }}><Text style={{ color: colors.ink, fontSize: 13, fontWeight: '800' }}>{props.members.find(member => member.user_id === reaction.senderId)?.nickname || 'Anggota'}</Text><Text numberOfLines={1} style={{ color: colors.muted, fontSize: 12 }}>{reaction.message}</Text></View>
    </Animated.View>}

    <View style={{ position: 'absolute', left: 0, right: 0, bottom: 0, height: TAB_BAR_HEIGHT, flexDirection: 'row', borderTopWidth: 1, borderColor: colors.line, backgroundColor: colors.white, paddingHorizontal: 14, paddingTop: 6, paddingBottom: 7, elevation: 10 }}>
      {tabs.map(item => {
        const active = tab === item.key;
        return <Pressable key={item.key} accessibilityRole="tab" accessibilityState={{ selected: active }} onPress={() => openTab(item.key)} style={({ pressed }) => [{ flex: 1, alignItems: 'center', justifyContent: 'center', gap: 3 }, pressed && { opacity: 0.7 }]}>
          <View style={{ width: 47, height: 32, alignItems: 'center', justifyContent: 'center' }}>
            <AppIcon name={active ? item.activeIcon : item.icon} color={active ? colors.teal : '#7C9390'} size={20} />
          </View>
          <Text style={{ color: active ? colors.deep : '#7C9390', fontSize: 11, fontWeight: active ? '800' : '500', letterSpacing: -0.1 }}>{item.key === 'people' ? 'Circle' : item.key === 'routes' ? t('Routes', 'Rute') : item.key === 'places' ? t('Places', 'Tempat') : t('Account', 'Akun')}</Text>
          {active && <View style={{ position: 'absolute', bottom: 0, width: 30, height: 2, borderRadius: 2, backgroundColor: colors.teal }} />}
        </Pressable>;
      })}
    </View>

    <GroupPicker visible={groupMenu} groups={props.groups} selectedId={props.group.id} busy={props.busy} members={props.members} avatars={props.avatars} onClose={() => setGroupMenu(false)} onSelect={group => { props.onSelectGroup(group); setGroupMenu(false); }} onCreate={() => openGroupForm('create')} onJoin={() => openGroupForm('join')} />
    <SosCountdown visible={sosOpen} onCancel={() => setSosOpen(false)} onSend={() => { setSosOpen(false); props.onSendPing('SOS: Butuh bantuan sekarang!'); }} />
    <GroupFormScreen mode={groupFormMode} nickname={props.nickname} groupName={props.groupName} inviteCode={props.inviteCode} busy={props.busy} onClose={() => setGroupFormMode(null)} onNicknameChange={props.onNicknameChange} onGroupNameChange={props.onGroupNameChange} onInviteCodeChange={props.onInviteCodeChange} onSubmit={props.onChangeGroup} />
  </View>;
}
