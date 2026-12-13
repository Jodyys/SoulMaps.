import { useEffect, useMemo, useRef, useState, type RefObject } from 'react';
import { Animated, Image, PanResponder, Pressable, StyleSheet, Text, useWindowDimensions, View } from 'react-native';
import type { Group, Member, Ping, Place, PlaceEvent, Position, RoutePoint } from './types';
import { PremiumSheet, type SheetTab } from './sheet/PremiumSheet';
import { GroupPicker } from './GroupPicker';
import { GroupFormScreen } from './GroupFormScreen';
import { colors, styles } from './styles';
import { AppIcon, type IconName } from './AppIcon';
import { stayLabel } from '../lib/stayDuration';
import { LeafletMap, type LeafletMapRef } from './LeafletMap';
import { useAppDialog } from './AppDialog';
import { useLanguage } from '../lib/i18n';

type Props = {
  group: Group; groups: Group[]; userId: string; members: Member[]; avatars: Record<string, string>;
  positions: Position[]; stays: Record<string, string>; places: Place[]; events: PlaceEvent[]; pings: Ping[]; route: RoutePoint[]; routeUser: string | null;
  draftPlace: { latitude: number; longitude: number } | null; placeName: string; placeRadius: number; sharing: boolean;
  backgroundSharing: boolean; localAlerts: boolean; pushEnabled: boolean; pushAvailable: boolean; busy: boolean; mapRef: RefObject<LeafletMapRef | null>;
  onRotateCode: () => void; onLeaveGroup: () => void; onSharingChange: (value: boolean) => void;
  onLocalAlertsChange: (value: boolean) => void; onPushChange: (value: boolean) => void;
  onDraftPlaceChange: (value: { latitude: number; longitude: number }) => void;
  onPlaceNameChange: (value: string) => void; onPlaceRadiusChange: (value: number) => void; onSavePlace: () => void; onRemovePlace: (place: Place) => void;
  onRouteChange: (userId: string) => void; onSignOut: () => void;
  nickname: string; groupName: string; inviteCode: string;
  onNicknameChange: (value: string) => void; onGroupNameChange: (value: string) => void;
  onInviteCodeChange: (value: string) => void; onChangeGroup: (create: boolean) => void;
  onSelectGroup: (group: Group) => void;
  profileEmail: string; onChangeAvatar: () => void; onRenameMember: (name: string) => void;
  onRenameGroup: (name: string) => void; onDeleteGroup: () => void; onTestLocalNotification: () => void; onSendPing: (message: string) => void;
};

const TAB_BAR_HEIGHT = 74;

const tabs: { key: SheetTab; icon: IconName; activeIcon: IconName; label: string }[] = [
  { key: 'people', icon: 'people-outline', activeIcon: 'people', label: 'Circle' },
  { key: 'routes', icon: 'navigate-outline', activeIcon: 'navigate', label: 'Routes' },
  { key: 'places', icon: 'location-outline', activeIcon: 'location', label: 'Places' },
  { key: 'account', icon: 'settings-outline', activeIcon: 'settings', label: 'Settings' },
];

function FloatingButton({ icon, label, onPress, color, bg }: { icon: IconName; label: string; onPress: () => void; color?: string; bg?: string }) {
  return <Pressable accessibilityRole="button" accessibilityLabel={label} onPress={onPress} style={({ pressed }) => [{ width: 46, height: 46, borderRadius: 15, backgroundColor: bg || colors.white, borderWidth: 1, borderColor: 'rgba(14,75,78,0.08)', alignItems: 'center', justifyContent: 'center', elevation: 6, shadowColor: '#0E3A3C', shadowOpacity: 0.14, shadowRadius: 12, shadowOffset: { width: 0, height: 4 } }, pressed && { opacity: 0.82 }]}><AppIcon name={icon} size={22} color={color} /></Pressable>;
}

export function GroupDetail(props: Props) {
  const showDialog = useAppDialog();
  const { t } = useLanguage();
  const { height } = useWindowDimensions();
  const [tab, setTab] = useState<SheetTab>('people');
  const [expanded, setExpanded] = useState(false);
  const [satellite, setSatellite] = useState(false);
  const [groupMenu, setGroupMenu] = useState(false);
  const [groupFormMode, setGroupFormMode] = useState<'create' | 'join' | null>(null);
  useEffect(() => { setGroupMenu(false); setGroupFormMode(null); }, [props.group.id]);

  const collapsedHeight = Math.min(height * 0.43, 360);
  const expandedHeight = Math.min(height * 0.83, 720);
  const maxTranslate = Math.max(0, expandedHeight - collapsedHeight);

  // 0 = expanded, maxTranslate = collapsed (runs 100% on native UI thread via translateY)
  const translateY = useRef(new Animated.Value(maxTranslate)).current;
  const currentTranslate = useRef(maxTranslate);
  const dragStart = useRef(maxTranslate);

  useEffect(() => {
    const sub = translateY.addListener(({ value }) => { currentTranslate.current = value; });
    return () => translateY.removeListener(sub);
  }, [translateY]);

  useEffect(() => {
    const target = expanded ? 0 : maxTranslate;
    currentTranslate.current = target;
    translateY.setValue(target);
  }, [maxTranslate]);

  const moveSheet = (open: boolean) => {
    setExpanded(open);
    Animated.spring(translateY, {
      toValue: open ? 0 : maxTranslate,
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
      translateY.setValue(Math.max(0, Math.min(maxTranslate, dragStart.current + gesture.dy)));
    },
    onPanResponderRelease: (_, gesture) => {
      if (Math.abs(gesture.dy) < 8) return moveSheet(!expanded);
      const shouldOpen = gesture.dy < -35 || gesture.vy < -0.35
        ? true
        : gesture.dy > 35 || gesture.vy > 0.35
          ? false
          : currentTranslate.current < maxTranslate / 2;
      moveSheet(shouldOpen);
    },
  }), [maxTranslate, expanded]);

  const openTab = (next: SheetTab) => { setTab(next); moveSheet(next !== 'people'); };
  const openGroupForm = (mode: 'create' | 'join') => { setGroupMenu(false); setGroupFormMode(mode); };
  const choosePlace = (point: { latitude: number; longitude: number }) => { props.onDraftPlaceChange(point); openTab('places'); };
  const ownPosition = props.positions.find(point => point.user_id === props.userId);

  const markers = useMemo(() => props.positions.map((point, index) => {
    const member = props.members.find(person => person.user_id === point.user_id);
    const fresh = Date.now() - Date.parse(point.updated_at) < 5 * 60_000;
    const speed = point.speed_kmh ?? 0;
    const label = fresh
      ? (speed >= 15 ? `${t('Driving', 'Berkendara')} · ${speed} km/h` : speed >= 3 ? `${t('Moving', 'Bergerak')} · ${speed} km/h` : stayLabel(props.stays[point.user_id]))
      : null;
    return {
      id: point.user_id,
      latitude: point.latitude,
      longitude: point.longitude,
      nickname: member?.nickname || '?',
      photo: props.avatars[point.user_id],
      label,
      accent: index % 2 ? colors.coral : colors.teal,
    };
  }), [props.positions, props.members, props.avatars, props.stays, t]);

  return <View style={styles.flex}>
    <LeafletMap
      ref={props.mapRef}
      satellite={satellite}
      style={StyleSheet.absoluteFill}
      onLongPress={choosePlace}
      initialRegion={{ latitude: ownPosition?.latitude || props.positions[0]?.latitude || -6.2, longitude: ownPosition?.longitude || props.positions[0]?.longitude || 106.8, latitudeDelta: 0.08, longitudeDelta: 0.08 }}
      markers={markers}
      circles={props.places}
      draftPlace={props.draftPlace}
    />

    <View style={{ position: 'absolute', top: 14, left: 16 }}><FloatingButton icon="settings-outline" label="Settings" onPress={() => openTab('account')} /></View>
    <Pressable accessibilityRole="button" onPress={() => setGroupMenu(true)} style={({ pressed }) => [{ position: 'absolute', top: 14, left: 72, right: 72, height: 46, backgroundColor: colors.white, borderRadius: 15, borderWidth: 1, borderColor: 'rgba(14,75,78,0.08)', paddingHorizontal: 12, flexDirection: 'row', alignItems: 'center', gap: 9, elevation: 6, shadowColor: '#0E3A3C', shadowOpacity: 0.14, shadowRadius: 12, shadowOffset: { width: 0, height: 4 } }, pressed && { opacity: 0.85 }]}>
      {props.members.length > 0 && <View style={{ flexDirection: 'row', alignItems: 'center' }}>
        {props.members.slice(0, 3).map((member, index) => {
          const uri = props.avatars[member.user_id];
          return <View key={member.user_id} style={{ width: 26, height: 26, borderRadius: 13, marginLeft: index ? -8 : 0, borderWidth: 2, borderColor: colors.white, backgroundColor: '#DDF5F0', alignItems: 'center', justifyContent: 'center', overflow: 'hidden' }}>
            {uri ? <Image source={{ uri }} fadeDuration={0} style={{ width: 26, height: 26 }} /> : <Text style={{ color: colors.teal, fontSize: 10, fontWeight: '900' }}>{member.nickname.slice(0, 1).toUpperCase()}</Text>}
          </View>;
        })}
      </View>}
      <Text numberOfLines={1} style={[styles.member, { flex: 1, fontSize: 15, fontWeight: '800', letterSpacing: -0.2 }]}>{props.group.name}</Text>
      <AppIcon name="chevron-down" size={17} color={colors.muted} />
    </Pressable>
    <View style={{ position: 'absolute', top: 14, right: 16 }}><FloatingButton icon="person-add-outline" label="Invite member" onPress={() => showDialog({ title: 'Invite to circle', message: `Share code ${props.group.invite_code} with someone you trust.`, tone: 'info' })} /></View>

    {!expanded && <Animated.View style={{ position: 'absolute', right: 18, bottom: expandedHeight + 16, gap: 10, transform: [{ translateY }] }}>
      <FloatingButton
        icon="warning-outline"
        label={t('SOS Emergency Alert', 'Peringatan Darurat SOS')}
        color={colors.coral}
        bg="#FFF5F2"
        onPress={() => showDialog({
          title: t('Send SOS alert?', 'Kirim peringatan SOS?'),
          message: t('This will immediately send a high-priority emergency alert to your circle.', 'Ini akan langsung mengirim notifikasi darurat prioritas tinggi ke pasanganmu.'),
          tone: 'danger',
          confirmLabel: t('Send SOS', 'Kirim SOS'),
          onConfirm: () => props.onSendPing(t('SOS: Need help right now!', 'SOS: Butuh bantuan sekarang!')),
        })}
      />
      <FloatingButton icon="locate-outline" label="Center location" onPress={() => ownPosition ? props.mapRef.current?.animateToRegion({ latitude: ownPosition.latitude, longitude: ownPosition.longitude, latitudeDelta: 0.02, longitudeDelta: 0.02 }, 500) : showDialog({ title: 'Location unavailable', message: 'Turn on location sharing and allow GPS permission so your position appears on the map.', tone: 'warning' })} />
      <FloatingButton icon={satellite ? 'map-outline' : 'layers-outline'} label="Toggle map style" onPress={() => setSatellite(current => !current)} />
      <FloatingButton icon="add" label="Add place" onPress={() => showDialog({ title: 'Add a place', message: 'Long-press anywhere on the map to pin a place.', tone: 'info' })} />
    </Animated.View>}

    <Animated.View style={{ position: 'absolute', left: 0, right: 0, bottom: TAB_BAR_HEIGHT, height: expandedHeight - TAB_BAR_HEIGHT, transform: [{ translateY }], backgroundColor: '#F7FBFA', borderTopLeftRadius: 28, borderTopRightRadius: 28, borderTopWidth: 1, borderColor: 'rgba(14,75,78,0.06)', shadowColor: '#0E3A3C', shadowOpacity: 0.14, shadowRadius: 20, shadowOffset: { width: 0, height: -6 }, elevation: 16, overflow: 'hidden' }}>
      <View {...pan.panHandlers} accessible accessibilityRole="adjustable" accessibilityLabel="Panel informasi, geser naik atau turun" style={{ height: 30, alignItems: 'center', justifyContent: 'center', backgroundColor: '#F7FBFA' }}><View style={{ width: 40, height: 4, borderRadius: 4, backgroundColor: '#C3D6D3' }} /></View>
      <View style={styles.flex}><PremiumSheet {...props} tab={tab} bottomPadding={expanded ? 28 : maxTranslate + 24} onManageGroups={openGroupForm} onRouteChange={userId => { props.onRouteChange(userId); if (tab !== 'routes') openTab('routes'); }} /></View>
    </Animated.View>

    <View style={{ position: 'absolute', left: 0, right: 0, bottom: 0, height: TAB_BAR_HEIGHT, flexDirection: 'row', borderTopWidth: 1, borderColor: '#E4EFEC', backgroundColor: colors.white, paddingHorizontal: 10, paddingTop: 6, paddingBottom: 6, elevation: 20 }}>
      {tabs.map(item => <Pressable key={item.key} accessibilityRole="tab" accessibilityState={{ selected: tab === item.key }} onPress={() => openTab(item.key)} style={({ pressed }) => [{ flex: 1, alignItems: 'center', justifyContent: 'center', gap: 4 }, pressed && { opacity: 0.72 }]}><View style={{ width: 52, height: 30, borderRadius: 14, backgroundColor: tab === item.key ? '#E3F5F1' : 'transparent', alignItems: 'center', justifyContent: 'center' }}><AppIcon name={tab === item.key ? item.activeIcon : item.icon} color={tab === item.key ? colors.deep : '#7E9793'} size={21} /></View><Text style={{ color: tab === item.key ? colors.deep : '#7E9793', fontSize: 11, fontWeight: tab === item.key ? '900' : '700' }}>{item.key === 'people' ? t('Circle', 'Grup') : item.key === 'routes' ? t('Routes', 'Rute') : item.key === 'places' ? t('Places', 'Tempat') : t('Settings', 'Pengaturan')}</Text></Pressable>)}
    </View>

    <GroupPicker visible={groupMenu} groups={props.groups} selectedId={props.group.id} busy={props.busy} members={props.members} avatars={props.avatars} onClose={() => setGroupMenu(false)} onSelect={group => { props.onSelectGroup(group); setGroupMenu(false); }} onCreate={() => openGroupForm('create')} onJoin={() => openGroupForm('join')} />
    <GroupFormScreen mode={groupFormMode} nickname={props.nickname} groupName={props.groupName} inviteCode={props.inviteCode} busy={props.busy} onClose={() => setGroupFormMode(null)} onNicknameChange={props.onNicknameChange} onGroupNameChange={props.onGroupNameChange} onInviteCodeChange={props.onInviteCodeChange} onSubmit={props.onChangeGroup} />
  </View>;
}
