import { useEffect, useRef, useState } from 'react';
import { AppState, Image, Linking, StatusBar, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import type { LeafletMapRef } from './components/LeafletMap';
import * as Battery from 'expo-battery';
import * as Location from 'expo-location';
import * as Updates from 'expo-updates';
import type { Session } from '@supabase/supabase-js';
import { supabase } from './lib/supabase';
import { currentBatteryInfo, LOCATION_TASK, reportBatteryTransition, TRACKING_GROUP_KEY } from './lib/tracking';
import { friendlyPingText } from './lib/activityText';
import { notifyAboutLowBattery, notifyAboutNewActivity, notifyAboutNewPing, useNotifications } from './lib/useNotifications';
import { useLocationSharing } from './lib/useLocationSharing';
import { chooseAndUploadAvatar } from './lib/profile';
import { stationarySince } from './lib/stayDuration';
import { detectJourneys } from './lib/autoJourney';
import { normalizeContactPhone } from './lib/contactPhone';
import { AuthScreen } from './components/AuthScreen';
import { InfinityTrailLoader } from './components/MotionPrimitives';
import { OnboardingScreen } from './components/OnboardingScreen';
import { useAppDialog } from './components/AppDialog';
import { GroupControls } from './components/GroupControls';
import { GroupDetail } from './components/GroupDetail';
import { styles } from './components/styles';
import { UiButton } from './components/UiButton';
import type { Group, Journey, Member, Ping, Position, Place, PlaceAlertPreference, PlaceEvent, RoutePoint } from './components/types';

function isConnectionError(message: string) {
  return /fetch failed|failed to fetch|network request failed|unknownhostexception|unable to resolve host/i.test(message);
}

export default function App() {
  const showDialog = useAppDialog();
  const [session, setSession] = useState<Session | null>(null);
  const [loading, setLoading] = useState(true);
  const [showOnboarding, setShowOnboarding] = useState(() => localStorage.getItem('soulmaps:onboarding:v2') !== 'seen');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [nickname, setNickname] = useState('');
  const [groupName, setGroupName] = useState('');
  const [inviteCode, setInviteCode] = useState('');
  const [groups, setGroups] = useState<Group[]>([]);
  const [selected, setSelected] = useState<Group | null>(null);
  const [members, setMembers] = useState<Member[]>([]);
  const [avatars, setAvatars] = useState<Record<string, string>>(() => {
    try {
      const raw = localStorage.getItem('soulmaps:avatars-cache:v1');
      return raw ? JSON.parse(raw) : {};
    } catch { return {}; }
  });
  const [phones, setPhones] = useState<Record<string, string>>({});
  const [positions, setPositions] = useState<Position[]>([]);
  const [stays, setStays] = useState<Record<string, string>>({});
  const [journeys, setJourneys] = useState<Record<string, Journey>>({});
  const [places, setPlaces] = useState<Place[]>([]);
  const [placeAlertPreferences, setPlaceAlertPreferences] = useState<PlaceAlertPreference[]>([]);
  const [events, setEvents] = useState<PlaceEvent[]>([]);
  const [pings, setPings] = useState<Ping[]>([]);
  const [routeUser, setRouteUser] = useState<string | null>(null);
  const [route, setRoute] = useState<RoutePoint[]>([]);
  const [placeName, setPlaceName] = useState('');
  const [placeRadius, setPlaceRadius] = useState(150);
  const [draftPlace, setDraftPlace] = useState<{ latitude: number; longitude: number } | null>(null);
  const [busy, setBusy] = useState(false);
  const [connectionIssue, setConnectionIssue] = useState(false);
  const { localAlerts, pushEnabled, pushBusy, pushAvailable, toggleLocalAlerts, togglePush, testLocalNotification, unregisterPush } = useNotifications(session?.user.id, showError);
  const { sharing, backgroundSharing, trackingBusy, toggleSharing } = useLocationSharing(
    selected, session, refresh, showError,
  );
  const map = useRef<LeafletMapRef | null>(null);
  const activeGroup = useRef<string | null>(null);
  const lastOtaCheck = useRef(0);

  useEffect(() => {
    if (__DEV__ || !Updates.isEnabled) return;
    let checking = false;
    async function checkAndApplyOta() {
      if (checking || Date.now() - lastOtaCheck.current < 5 * 60_000) return;
      checking = true;
      lastOtaCheck.current = Date.now();
      try {
        const result = await Updates.checkForUpdateAsync();
        if (result.isAvailable) {
          await Updates.fetchUpdateAsync();
          await Updates.reloadAsync();
        }
      } catch {} finally {
        checking = false;
      }
    }
    checkAndApplyOta();
    const sub = AppState.addEventListener('change', state => {
      if (state === 'active') checkAndApplyOta();
    });
    return () => sub.remove();
  }, []);
  const lastEventId = useRef<number | null>(null);
  const lastPingId = useRef<number | null>(null);
  const lowBatteryAlerted = useRef<Record<string, boolean>>({});
  const lastAvatarSync = useRef(0);
  const avatarSyncing = useRef(false);
  const lastStaySync = useRef(0);
  const refreshing = useRef(false);
  const [pullRefreshing, setPullRefreshing] = useState(false);

  useEffect(() => {
    supabase.auth.getSession().then(({ data }) => { setSession(data.session); setLoading(false); });
    const { data: { subscription } } = supabase.auth.onAuthStateChange((_event, next) => setSession(next));
    return () => subscription.unsubscribe();
  }, []);

  useEffect(() => {
    let alive = true;
    const handleAuthLink = async (url: string | null | undefined) => {
      if (!alive || !url?.startsWith('kabarin://auth/callback')) return;
      const query = new URLSearchParams(url.split('?')[1]?.split('#')[0] || '');
      const fragment = new URLSearchParams(url.split('#')[1] || '');
      const errorMessage = fragment.get('error_description') || query.get('error_description');
      if (errorMessage) return showError(errorMessage);
      const accessToken = fragment.get('access_token');
      const refreshToken = fragment.get('refresh_token');
      if (accessToken && refreshToken) {
        const { error } = await supabase.auth.setSession({ access_token: accessToken, refresh_token: refreshToken });
        if (error) showError(`Konfirmasi email gagal: ${error.message}`);
      } else if (query.get('code')) {
        const { error } = await supabase.auth.exchangeCodeForSession(query.get('code')!);
        if (error) showError(`Konfirmasi email gagal: ${error.message}`);
      }
    };
    Linking.getInitialURL().then(handleAuthLink).catch(() => {});
    const linkSub = Linking.addEventListener('url', event => { handleAuthLink(event.url); });
    return () => { alive = false; linkSub.remove(); };
  }, []);

  useEffect(() => {
    if (__DEV__ || !Updates.isEnabled) return;
    let checking = false;
    const syncUpdate = async () => {
      if (checking) return;
      checking = true;
      try {
        const res = await Updates.checkForUpdateAsync();
        if (res.isAvailable) {
          // Download silently and apply on next cold start so reloadAsync never interrupts active location sharing.
          await Updates.fetchUpdateAsync();
        }
      } catch {}
      finally { checking = false; }
    };
    syncUpdate();
    const sub = AppState.addEventListener('change', state => { if (state === 'active') syncUpdate(); });
    return () => sub.remove();
  }, []);

  useEffect(() => {
    if (!session) { setGroups([]); setSelected(null); return; }
    setNickname(current => current.trim() || String(session.user.user_metadata?.name || ''));
    loadGroups();
  }, [session?.user.id]);

  useEffect(() => {
    activeGroup.current = selected?.id || null;
    lastEventId.current = null;
    lastPingId.current = null;
    lowBatteryAlerted.current = {};
    lastAvatarSync.current = 0;
    avatarSyncing.current = false;
    lastStaySync.current = 0;
    // Keep cached avatars visible while refreshing in background
    setPlaceAlertPreferences([]);
    setPhones({});
    setJourneys({});
    setDraftPlace(null);
    setRouteUser(null);
    setRoute([]);
    if (!selected) { setMembers([]); setPositions([]); setStays({}); setJourneys({}); setPlaces([]); setEvents([]); setPings([]); return; }
    refresh(selected.id);
    let realtimeTimer: ReturnType<typeof setTimeout> | null = null;
    const scheduleRefresh = () => {
      if (AppState.currentState !== 'active' || realtimeTimer) return;
      realtimeTimer = setTimeout(() => { realtimeTimer = null; refresh(selected.id); }, 1500);
    };
    const timer = setInterval(() => {
      if (AppState.currentState === 'active') refresh(selected.id);
    }, 12000);
    const appSub = AppState.addEventListener('change', state => {
      if (state === 'active') refresh(selected.id);
    });
    const channel = supabase
      .channel(`group-${selected.id}`)
      .on('postgres_changes', { event: '*', schema: 'public', table: 'locations', filter: `group_id=eq.${selected.id}` }, scheduleRefresh)
      .on('postgres_changes', { event: 'INSERT', schema: 'public', table: 'place_events', filter: `group_id=eq.${selected.id}` }, () => refresh(selected.id))
      .on('postgres_changes', { event: 'INSERT', schema: 'public', table: 'pings', filter: `group_id=eq.${selected.id}` }, () => refresh(selected.id))
      .on('postgres_changes', { event: '*', schema: 'public', table: 'profiles' }, () => { lastAvatarSync.current = 0; scheduleRefresh(); })
      .subscribe();
    return () => {
      clearInterval(timer);
      if (realtimeTimer) clearTimeout(realtimeTimer);
      appSub.remove();
      supabase.removeChannel(channel);
    };
  }, [selected?.id]);

  useEffect(() => {
    if (!selected || !session || !sharing) return;
    const syncBattery = async () => {
      const { battery_pct, battery_charging } = await currentBatteryInfo();
      if (battery_pct === null) return;
      await supabase.from('locations').update({
        battery_pct,
        battery_charging,
        updated_at: new Date().toISOString(),
      } as Record<string, unknown>)
        .eq('group_id', selected.id).eq('user_id', session.user.id);
      await reportBatteryTransition(selected.id, session.user.id, battery_pct, battery_charging).catch(() => {});
      refresh(selected.id);
    };
    syncBattery();
    const levelSub = Battery.addBatteryLevelListener(() => { syncBattery(); });
    const stateSub = Battery.addBatteryStateListener(() => { syncBattery(); });
    return () => { levelSub.remove(); stateSub.remove(); };
  }, [selected?.id, session?.user.id, sharing]);

  useEffect(() => {
    if (!selected || !routeUser) { setRoute([]); return; }
    const groupId = selected.id;
    let active = true;
    const loadRoute = async () => {
      const { data, error } = await supabase.from('location_history')
        .select('latitude,longitude,recorded_at').eq('group_id', groupId).eq('user_id', routeUser)
        .order('recorded_at', { ascending: false }).limit(2000);
      if (error) { if (isConnectionError(error.message)) { setConnectionIssue(true); return; } return showError(error.message); }
      if (!active) return;
      setRoute((data || []).reverse());
    };
    loadRoute();
    const timer = setInterval(() => {
      if (AppState.currentState === 'active') loadRoute();
    }, 60000);
    return () => { active = false; clearInterval(timer); };
  }, [selected?.id, routeUser]);

  async function loadGroups() {
    const { data, error } = await supabase.from('groups').select('id,name,invite_code,created_by').order('created_at');
    if (error) { if (isConnectionError(error.message)) { setConnectionIssue(true); return; } return showError(error.message); }
    setConnectionIssue(false);
    setGroups(data || []);
    setSelected(current => (data || []).find(group => group.id === current?.id) || data?.[0] || null);
  }

  async function refresh(groupId: string) {
    if (refreshing.current) return;
    refreshing.current = true;
    try {
    const [people, pointsRaw, savedPlaces, recentEvents, recentPingsRaw, alertPrefs] = await Promise.all([
      supabase.from('members').select('user_id,nickname').eq('group_id', groupId),
      supabase.from('locations').select('user_id,latitude,longitude,updated_at,battery_pct,battery_charging,speed_kmh').eq('group_id', groupId),
      supabase.from('places').select('id,name,latitude,longitude,radius_m,created_by').eq('group_id', groupId),
      supabase.from('place_events').select('id,user_id,place_id,kind,occurred_at').eq('group_id', groupId).order('occurred_at', { ascending: false }).limit(100),
      supabase.from('pings').select('id,user_id,message,created_at,latitude,longitude').eq('group_id', groupId).order('created_at', { ascending: false }).limit(50),
      supabase.from('place_alert_preferences').select('place_id,arrived,left_place').eq('user_id', session?.user.id || ''),
    ]);
    const points = pointsRaw.error
      ? await supabase.from('locations').select('user_id,latitude,longitude,updated_at').eq('group_id', groupId)
      : pointsRaw;
    const recentPings = recentPingsRaw.error
      ? await supabase.from('pings').select('id,user_id,message,created_at').eq('group_id', groupId).order('created_at', { ascending: false }).limit(50)
      : recentPingsRaw;
    if (people.error || points.error || savedPlaces.error || recentEvents.error) {
      const message = people.error?.message || points.error?.message || savedPlaces.error?.message || recentEvents.error?.message || 'Gagal memuat data grup';
      if (isConnectionError(message)) { setConnectionIssue(true); return; }
      return showError(message);
    }
    setConnectionIssue(false);
    if (activeGroup.current !== groupId) return;
    if (!recentPings.error) {
      const newestPingId = Math.max(0, ...(recentPings.data || []).map(p => p.id));
      const newPing = lastPingId.current !== null ? (recentPings.data || []).find(p => p.id > lastPingId.current! && p.user_id !== session?.user.id) : null;
      if (newPing) notifyAboutNewPing({
        memberName: (people.data || []).find(member => member.user_id === newPing.user_id)?.nickname || 'Member',
        message: friendlyPingText(newPing.message),
      }).catch(() => {});
      lastPingId.current = Math.max(lastPingId.current || 0, newestPingId);
      setPings(recentPings.data || []);
    }
    const newestEventId = Math.max(0, ...(recentEvents.data || []).map(event => event.id));
    const newEvent = lastEventId.current !== null ? (recentEvents.data || []).find(event => event.id > lastEventId.current! && event.user_id !== session?.user.id) : null;
    const eventSetting = (alertPrefs.data || []).find(pref => pref.place_id === newEvent?.place_id);
    if (newEvent && (!eventSetting || (newEvent.kind === 'arrived' ? eventSetting.arrived : eventSetting.left_place))) notifyAboutNewActivity({
      memberName: (people.data || []).find(member => member.user_id === newEvent.user_id)?.nickname || 'Anggota',
      placeName: (savedPlaces.data || []).find(place => place.id === newEvent.place_id)?.name || 'tempat penting',
      kind: newEvent.kind === 'left' ? 'left' : 'arrived',
    }).catch(error => showError(`Notifikasi belum bisa ditampilkan: ${String(error)}`));
    lastEventId.current = Math.max(lastEventId.current || 0, newestEventId);
    for (const point of points.data || []) {
      if (point.user_id === session?.user.id) continue;
      const pct = (point as Position).battery_pct;
      const charging = Boolean((point as Position).battery_charging);
      if (typeof pct === 'number' && pct <= 15 && !charging) {
        if (!lowBatteryAlerted.current[point.user_id]) {
          lowBatteryAlerted.current[point.user_id] = true;
          const name = (people.data || []).find(member => member.user_id === point.user_id)?.nickname || 'Member';
          notifyAboutLowBattery(name, pct).catch(() => {});
        }
      } else if (charging || (typeof pct === 'number' && pct > 15)) {
        lowBatteryAlerted.current[point.user_id] = false;
      }
    }
    setMembers(people.data || []);
    setPositions(points.data || []);
    if (Date.now() - lastStaySync.current > 60000 && points.data?.length) {
      lastStaySync.current = Date.now();
      const { data: history, error: historyError } = await supabase.from('location_history')
        .select('user_id,latitude,longitude,recorded_at').eq('group_id', groupId)
        .order('recorded_at', { ascending: false }).limit(300);
      if (!historyError && activeGroup.current === groupId) {
        setStays(stationarySince(points.data, history || []));
        setJourneys(detectJourneys(points.data, history || []));
      }
    }
    setPlaces(savedPlaces.data || []);
    if (!alertPrefs.error) setPlaceAlertPreferences(alertPrefs.data || []);
    setEvents(recentEvents.data || []);
    if (Date.now() - lastAvatarSync.current > 60000 && people.data?.length && !avatarSyncing.current) {
      avatarSyncing.current = true;
      try {
        const profileIds = people.data.map(member => member.user_id);
        const profileQuery = await supabase.from('profiles').select('user_id,avatar_path,phone_e164').in('user_id', profileIds);
        const { data: profiles, error: profilesError } = profileQuery.error
          ? await supabase.from('profiles').select('user_id,avatar_path').in('user_id', profileIds)
          : profileQuery;
        if (!profilesError) {
          if (activeGroup.current === groupId) setPhones(Object.fromEntries((profiles || []).map(profile => [profile.user_id, (profile as { phone_e164?: string | null }).phone_e164]).filter((entry): entry is [string, string] => Boolean(entry[1]))));
          const images = await Promise.all((profiles || []).filter(profile => profile.avatar_path).map(async profile => {
            const { data } = await supabase.storage.from('avatars').createSignedUrl(profile.avatar_path!, 3600);
            return data?.signedUrl ? ([profile.user_id, data.signedUrl] as const) : null;
          }));
          if (activeGroup.current === groupId) setAvatars(current => {
            const next = { ...current, ...Object.fromEntries(images.filter((entry): entry is readonly [string, string] => !!entry)) };
            try { localStorage.setItem('soulmaps:avatars-cache:v1', JSON.stringify(next)); } catch {}
            return next;
          });
          if (activeGroup.current === groupId) lastAvatarSync.current = Date.now();
        }
      } finally { avatarSyncing.current = false; }
    }
    } finally { refreshing.current = false; setPullRefreshing(false); }
  }

  function showError(message: string) {
    const offline = isConnectionError(message);
    showDialog({ title: offline ? 'Koneksi bermasalah' : 'Something went wrong', message: offline ? 'Tidak bisa menghubungi server. Periksa internet atau DNS pribadi/VPN di HP, lalu coba lagi.' : message, tone: 'warning' });
  }


  async function signOut() {
    if (sharing) await toggleSharing(false, { manual: false });
    try {
      if (await Location.hasStartedLocationUpdatesAsync(LOCATION_TASK)) await Location.stopLocationUpdatesAsync(LOCATION_TASK);
    } catch (error) { return showError(`Pelacakan belum berhenti: ${String(error)}`); }
    localStorage.removeItem(TRACKING_GROUP_KEY);
    if (!(await unregisterPush())) return;
    const { error } = await supabase.auth.signOut();
    if (error) return showError(error.message);
    localStorage.removeItem('soulmaps:onboarding:v2');
    setShowOnboarding(true);
  }

  async function sendPing(message: string) {
    if (!selected || !session || !message.trim()) return;
    setBusy(true);
    const isSos = message.startsWith('SOS:');
    const isCheckIn = message.startsWith('CHECKIN:');
    let coordinates: { latitude: number; longitude: number } | null = null;
    if (isSos || isCheckIn) {
      try {
        const existingPermission = await Location.getForegroundPermissionsAsync();
        const permission = existingPermission.granted ? existingPermission : await Location.requestForegroundPermissionsAsync();
        if (permission.granted) {
          const latest = await Promise.race([
            Location.getCurrentPositionAsync({ accuracy: Location.Accuracy.Balanced }),
            new Promise<null>(resolve => setTimeout(() => resolve(null), 5000)),
          ]);
          if (latest) coordinates = { latitude: latest.coords.latitude, longitude: latest.coords.longitude };
        }
      } catch {}
      if (!coordinates) {
        const cached = positions.find(point => point.user_id === session.user.id);
        if (cached && Date.now() - Date.parse(cached.updated_at) < 10 * 60_000) coordinates = { latitude: cached.latitude, longitude: cached.longitude };
      }
    }
    if (isCheckIn && !coordinates) {
      setBusy(false);
      return showError('Lokasi saat ini belum tersedia. Aktifkan GPS dan izin lokasi, lalu coba check-in lagi.');
    }
    const { error } = await supabase.from('pings').insert({ group_id: selected.id, user_id: session.user.id, message: message.trim(), ...((isSos || isCheckIn) ? { latitude: coordinates?.latitude ?? null, longitude: coordinates?.longitude ?? null } : {}) });
    setBusy(false);
    if (error) return showError(isSos && (error.code === '42703' || error.code === 'PGRST204')
      ? 'Jalankan ulang supabase/couple-features.sql di Supabase SQL Editor agar SOS dapat menyimpan lokasi.'
      : error.code === '42P01' || error.code === 'PGRST205'
        ? 'Jalankan supabase/couple-features.sql di Supabase SQL Editor untuk mengaktifkan pesan cepat.'
        : error.message);
    if (isSos) {
      showDialog({ title: 'SOS berhasil dicatat', message: coordinates ? 'Anggota lain dapat melihat SOS dan lokasimu di grup. Pengiriman push bergantung pada pengaturan perangkat dan server.' : 'Anggota lain dapat melihat SOS di grup. Lokasi saat ini belum tersedia; cek izin GPS. Pengiriman push bergantung pada pengaturan perangkat dan server.', tone: 'success' });
    }
    refresh(selected.id);
  }

  async function changePlaceAlert(placeId: string, kind: 'arrived' | 'left_place', enabled: boolean) {
    if (!session) return;
    const current = placeAlertPreferences.find(pref => pref.place_id === placeId);
    const next = { place_id: placeId, arrived: current?.arrived ?? true, left_place: current?.left_place ?? true, [kind]: enabled };
    setPlaceAlertPreferences(previous => [...previous.filter(pref => pref.place_id !== placeId), next]);
    const { error } = await supabase.from('place_alert_preferences').upsert({ user_id: session.user.id, ...next });
    if (error) {
      setPlaceAlertPreferences(previous => [...previous.filter(pref => pref.place_id !== placeId), ...(current ? [current] : [])]);
      showError(error.message);
    }
  }

  async function savePlace() {
    if (!selected || !session || !draftPlace || !placeName.trim()) return showError('Pastikan lokasi tersedia dan isi nama tempat.');
    setBusy(true);
    const { error } = await supabase.from('places').insert({
      group_id: selected.id, created_by: session.user.id, name: placeName.trim(),
      ...draftPlace, radius_m: placeRadius,
    });
    setBusy(false);
    if (error) return showError(error.message);
    setPlaceName(''); setPlaceRadius(150); setDraftPlace(null);
    refresh(selected.id);
  }

  async function startPlace() {
    const cached = positions.find(point => point.user_id === session?.user.id);
    if (cached && Date.now() - Date.parse(cached.updated_at) < 5 * 60_000) {
      setDraftPlace({ latitude: cached.latitude, longitude: cached.longitude });
      return;
    }
    try {
      const permission = await Location.requestForegroundPermissionsAsync();
      if (permission.status !== 'granted') return showError('Izinkan lokasi untuk menyimpan tempat di posisi saat ini.');
      const current = await Location.getCurrentPositionAsync({ accuracy: Location.Accuracy.Balanced });
      setDraftPlace({ latitude: current.coords.latitude, longitude: current.coords.longitude });
    } catch {
      showError('Lokasi saat ini belum tersedia. Coba lagi setelah GPS aktif.');
    }
  }

  async function rotateCode() {
    if (!selected) return;
    setBusy(true);
    const { data, error } = await supabase.rpc('rotate_invite_code', { gid: selected.id });
    setBusy(false);
    if (error) return showError(error.code === 'PGRST202' || error.code === '42883'
      ? 'Fungsi ganti kode belum tersedia. Jalankan supabase/group-management.sql di SQL Editor, lalu coba lagi.'
      : `Kode undangan belum berubah: ${error.message}`);
    setSelected({ ...selected, invite_code: data });
    setGroups(current => current.map(group => group.id === selected.id ? { ...group, invite_code: data } : group));
  }

  async function changeAvatar() {
    if (!session) return;
    try {
      setBusy(true);
      const url = await chooseAndUploadAvatar(session.user.id);
      if (url) { setAvatars(current => ({ ...current, [session.user.id]: url })); lastAvatarSync.current = 0; }
    } catch (error) { showError(`Foto profil gagal disimpan: ${String(error)}`); }
    finally { setBusy(false); }
  }

  async function renameMember(name: string) {
    if (!selected) return;
    if (!name.trim()) return showError('Isi nama profil dulu.');
    setBusy(true);
    const { error } = await supabase.rpc('rename_my_member', { gid: selected.id, new_name: name.trim() });
    setBusy(false);
    if (error) return showError(error.code === 'PGRST202' || error.code === '42883'
      ? 'Fitur simpan nama belum dipasang di Supabase. Jalankan supabase/group-management.sql di SQL Editor, lalu coba lagi.'
      : `Nama belum tersimpan: ${error.message}`);
    await refresh(selected.id);
  }

  async function saveContactPhone(value: string) {
    if (!session) return;
    const normalized = value.trim() ? normalizeContactPhone(value) : null;
    if (value.trim() && !normalized) return showError('Nomor belum valid. Pakai format 08..., 62..., atau +62...');
    setBusy(true);
    const { error } = await supabase.from('profiles').upsert({ user_id: session.user.id, phone_e164: normalized, updated_at: new Date().toISOString() });
    setBusy(false);
    if (error) return showError(error.code === '42703' || error.code === 'PGRST204'
      ? 'Kolom nomor belum ada. Jalankan supabase/contact-phone.sql di Supabase SQL Editor.'
      : `Nomor belum tersimpan: ${error.message}`);
    setPhones(current => { const next = { ...current }; if (normalized) next[session.user.id] = normalized; else delete next[session.user.id]; return next; });
    lastAvatarSync.current = 0;
  }

  async function renameGroup(name: string) {
    if (!selected) return;
    if (!name.trim()) return showError('Isi nama grup dulu.');
    setBusy(true);
    const { error } = await supabase.rpc('rename_group', { gid: selected.id, new_name: name.trim() });
    setBusy(false);
    if (error) return showError(error.code === 'PGRST202' || error.code === '42883'
      ? 'Fitur edit grup belum dipasang di Supabase. Jalankan supabase/group-management.sql di SQL Editor, lalu coba lagi.'
      : `Nama grup belum tersimpan: ${error.message}`);
    setSelected(current => current ? { ...current, name: name.trim() } : current);
    setGroups(current => current.map(group => group.id === selected.id ? { ...group, name: name.trim() } : group));
  }

  async function deleteGroup() {
    if (!selected) return;
    if (sharing || localStorage.getItem(TRACKING_GROUP_KEY) === selected.id) await toggleSharing(false, { manual: false });
    try {
      if (await Location.hasStartedLocationUpdatesAsync(LOCATION_TASK)) return showError('Berhenti berbagi lokasi dulu sebelum menghapus grup.');
    } catch (error) { return showError(String(error)); }
    setBusy(true);
    const { error } = await supabase.rpc('delete_group', { gid: selected.id });
    setBusy(false);
    if (error) return showError(error.code === 'PGRST202' || error.code === '42883'
      ? 'Fungsi hapus grup belum tersedia. Jalankan supabase/group-management.sql di SQL Editor, lalu coba lagi.'
      : `Grup belum terhapus: ${error.message}`);
    setSelected(null);
    await loadGroups();
  }

  async function leaveGroup() {
    if (!selected || !session) return;
    if (sharing || localStorage.getItem(TRACKING_GROUP_KEY) === selected.id) await toggleSharing(false, { manual: false });
    try {
      if (await Location.hasStartedLocationUpdatesAsync(LOCATION_TASK)) return showError('Berhenti berbagi lokasi dulu sebelum keluar grup.');
    } catch (error) { return showError(String(error)); }
    setBusy(true);
    const { error } = await supabase.rpc('leave_group', { gid: selected.id });
    setBusy(false);
    if (error) return showError(error.message);
    await loadGroups();
  }

  async function removePlace(place: Place) {
    if (!selected) return;
    const { error } = await supabase.from('places').delete().eq('id', place.id).eq('group_id', selected.id);
    if (error) showError(error.message);
    else refresh(selected.id);
  }

  async function updatePlace(place: Place, name: string, radius: number): Promise<boolean> {
    if (!selected || !session) return false;
    const cleanName = name.trim();
    if (!cleanName || cleanName.length > 60 || ![100, 150, 300, 500, 750, 1000].includes(radius)) return false;
    setBusy(true);
    const { data, error } = await supabase.from('places').update({ name: cleanName, radius_m: radius })
      .eq('id', place.id).eq('group_id', selected.id).select('id').single();
    setBusy(false);
    if (error || !data) {
      showError(error?.code === '42501' || error?.code === 'PGRST116' ? 'Izin edit tempat belum aktif. Jalankan supabase/place-edit.sql di Supabase SQL Editor.' : error?.message || 'Tempat gagal disimpan.');
      return false;
    }
    setPlaces(current => current.map(item => item.id === place.id ? { ...item, name: cleanName, radius_m: radius } : item));
    return true;
  }

  async function authenticate(signUp: boolean) {
    if (!email.trim() || !password) return showError('Isi email dan kata sandi.');
    if (signUp && !nickname.trim()) return showError('Isi nama kamu untuk daftar akun.');
    setBusy(true);
    const { error } = signUp
      ? await supabase.auth.signUp({ email: email.trim(), password, options: { data: { name: nickname.trim() }, emailRedirectTo: 'kabarin://auth/callback' } })
      : await supabase.auth.signInWithPassword({ email: email.trim(), password });
    setBusy(false);
    if (error) showError(error.message);
    else if (signUp) showDialog({ title: 'Cek email kamu', message: 'Buka tautan konfirmasi di email untuk mengaktifkan akun.', tone: 'success' });
  }

  async function changeGroup(create: boolean) {
    if (!nickname.trim() || (create ? !groupName.trim() : !inviteCode.trim())) return showError('Isi nama kamu dan nama grup atau kode undangan.');
    if (sharing) await toggleSharing(false, { manual: false });
    setBusy(true);
    const { data, error } = create
      ? await supabase.rpc('create_group', { group_name: groupName.trim(), display_name: nickname.trim() })
      : await supabase.rpc('join_group', { code: inviteCode.trim(), display_name: nickname.trim() });
    setBusy(false);
    if (error) return showError(error.message);
    await loadGroups();
    const { data: group } = await supabase.from('groups').select('id,name,invite_code,created_by').eq('id', data).single();
    if (group) setSelected(group);
    setGroupName(''); setInviteCode('');
  }

  if (loading) return (
    <SafeAreaView style={{ flex: 1, backgroundColor: '#03544E', alignItems: 'center', justifyContent: 'center', padding: 24 }}>
      <StatusBar barStyle="light-content" />
      <Image source={require('./assets/soulmaps-splash.png')} fadeDuration={0} resizeMode="contain" style={{ width: 188, height: 150 }} />
      <Text style={{ color: '#FFFFFF', fontSize: 28, fontWeight: '900', letterSpacing: -0.8, marginTop: 18 }}>Soulmaps</Text>
      <Text style={{ color: '#B7DFD9', fontSize: 13, fontWeight: '600', marginTop: 4 }}>Stay close, anywhere.</Text>
      <View style={{ marginTop: 28 }}>
        <InfinityTrailLoader color="#B7DFD9" size={64} />
      </View>
    </SafeAreaView>
  );
  if (!session && showOnboarding) return <OnboardingScreen onDone={() => { localStorage.setItem('soulmaps:onboarding:v2', 'seen'); setShowOnboarding(false); }} />;
  if (!session) return <AuthScreen
    name={nickname} email={email} password={password} busy={busy}
    onNameChange={setNickname} onEmailChange={setEmail} onPasswordChange={setPassword} onAuthenticate={authenticate}
  />;

  const uiBusy = busy || pushBusy || trackingBusy;
  return <SafeAreaView style={styles.page} edges={selected ? ['top', 'left', 'right'] : undefined}>
    <StatusBar barStyle="dark-content" />
    {!selected && <><View style={[styles.header, { zIndex: 2, elevation: 2 }]}><View style={styles.brandRow}><Image source={require('./assets/soulmaps-splash.png')} fadeDuration={0} style={{ width: 36, height: 36, borderRadius: 11 }} /><Text style={styles.brandText}>Soulmaps</Text></View><UiButton label="Sign out" secondary compact disabled={uiBusy} onPress={signOut} /></View><GroupControls
      nickname={nickname} groupName={groupName} inviteCode={inviteCode}
      groups={groups} busy={uiBusy}
      onNicknameChange={setNickname} onGroupNameChange={setGroupName} onInviteCodeChange={setInviteCode}
      onChangeGroup={changeGroup}
      onSelectGroup={async group => { if (sharing) await toggleSharing(false, { manual: false }); setSelected(group); }}
    /></>}
    {selected ? <GroupDetail
      group={selected} groups={groups} userId={session.user.id} members={members} avatars={avatars} phones={phones} positions={positions} stays={stays} journeys={journeys}
      places={places} events={events} pings={pings} placeAlertPreferences={placeAlertPreferences} route={route} routeUser={routeUser}
      draftPlace={draftPlace} placeName={placeName} placeRadius={placeRadius} sharing={sharing}
      backgroundSharing={backgroundSharing} localAlerts={localAlerts} pushEnabled={pushEnabled} pushAvailable={pushAvailable}
      busy={uiBusy} connectionIssue={connectionIssue} mapRef={map}
      onRotateCode={rotateCode} onLeaveGroup={leaveGroup} onRenameGroup={renameGroup} onDeleteGroup={deleteGroup} onRefresh={() => { if (!refreshing.current) { setPullRefreshing(true); void refresh(selected.id); } }} refreshing={pullRefreshing}
      onChangeAvatar={changeAvatar} onRenameMember={renameMember} onSaveContactPhone={saveContactPhone} profileEmail={session.user.email || ''} onTestLocalNotification={testLocalNotification} onSendPing={sendPing}
      onSharingChange={toggleSharing} onLocalAlertsChange={toggleLocalAlerts} onPushChange={togglePush}
      onDraftPlaceChange={setDraftPlace} onStartPlace={startPlace} onPlaceNameChange={setPlaceName} onPlaceRadiusChange={setPlaceRadius}
      onSavePlace={savePlace} onUpdatePlace={updatePlace} onRemovePlace={removePlace} onPlaceAlertChange={changePlaceAlert}
      onRouteChange={userId => setRouteUser(current => current === userId ? null : userId)}
      nickname={nickname} groupName={groupName} inviteCode={inviteCode}
      onNicknameChange={setNickname} onGroupNameChange={setGroupName} onInviteCodeChange={setInviteCode}
      onChangeGroup={changeGroup} onSelectGroup={async group => { if (sharing) await toggleSharing(false, { manual: false }); setSelected(group); }} onSignOut={signOut}
    /> : null}
  </SafeAreaView>;
}
