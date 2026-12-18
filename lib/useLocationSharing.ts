import { useEffect, useRef, useState } from 'react';
import { AppState } from 'react-native';
import * as Location from 'expo-location';
import * as TaskManager from 'expo-task-manager';
import type { LocationSubscription } from 'expo-location';
import type { Session } from '@supabase/supabase-js';
import type { Group } from '../components/types';
import { supabase } from './supabase';
import { currentBatteryInfo, LOCATION_TASK, TRACKING_GROUP_KEY } from './tracking';

const PAUSED_KEY_PREFIX = 'soulmaps-sharing-paused:';

export function useLocationSharing(
  selected: Group | null,
  session: Session | null,
  refresh: (groupId: string) => Promise<void>,
  clearOwnRoute: () => void,
  showError: (message: string) => void,
) {
  const [sharing, setSharing] = useState(false);
  const [backgroundSharing, setBackgroundSharing] = useState(false);
  const [trackingBusy, setTrackingBusy] = useState(false);
  const watcher = useRef<LocationSubscription | null>(null);
  const autoTried = useRef<string | null>(null);

  async function publishOnce(groupId: string, userId: string) {
    // Balanced uses Google Fused Wi-Fi location, resolving in <1s indoors even in Airplane Mode + Wi-Fi.
    const pos = await Promise.race([
      Location.getCurrentPositionAsync({ accuracy: Location.Accuracy.Balanced }).catch(() => null),
      new Promise<null>(resolve => setTimeout(() => resolve(null), 6000)),
    ]) || await Location.getLastKnownPositionAsync({ maxAge: 120_000 }).catch(() => null);
    if (!pos) return;
    if (pos.coords.accuracy !== null && pos.coords.accuracy > 500) return;
    const { battery_pct, battery_charging } = await currentBatteryInfo();
    const speed_kmh = pos.coords.speed !== null && pos.coords.speed >= 0 ? Math.round(pos.coords.speed * 3.6) : null;
    const payload = {
      group_id: groupId, user_id: userId,
      latitude: pos.coords.latitude, longitude: pos.coords.longitude,
      updated_at: new Date(pos.timestamp).toISOString(),
    };
    const extra = { ...(battery_pct !== null ? { battery_pct, battery_charging } : {}), ...(speed_kmh !== null ? { speed_kmh } : {}) };
    let { error } = await supabase.from('locations').upsert((Object.keys(extra).length ? { ...payload, ...extra } : payload) as Record<string, unknown>);
    if (error && Object.keys(extra).length) ({ error } = await supabase.from('locations').upsert(payload));
    if (!error) refresh(groupId);
  }

  useEffect(() => {
    if (!selected || !session || !sharing) return;
    const sub = AppState.addEventListener('change', state => {
      if (state === 'active') publishOnce(selected.id, session.user.id).catch(() => {});
    });
    const timer = setInterval(() => {
      if (AppState.currentState === 'active') publishOnce(selected.id, session.user.id).catch(() => {});
    }, 45_000);
    return () => { sub.remove(); clearInterval(timer); };
  }, [selected?.id, session?.user.id, sharing]);

  useEffect(() => {
    let alive = true;
    watcher.current?.remove(); watcher.current = null;
    setSharing(false); setBackgroundSharing(false);
    if (!selected || !session) return () => { alive = false; };
    const groupId = selected.id;
    const userId = session.user.id;
    (async () => {
      const active = localStorage.getItem(TRACKING_GROUP_KEY) === groupId
        && await Location.hasStartedLocationUpdatesAsync(LOCATION_TASK).catch(() => false);
      if (!alive) return;
      if (active) {
        setSharing(true); setBackgroundSharing(true);
        // Immediately refresh position on app open so stationary pins never stay stuck on an old road fix.
        publishOnce(groupId, userId).catch(() => {});
        return;
      }
      if (autoTried.current === groupId || localStorage.getItem(PAUSED_KEY_PREFIX + groupId) === '1') return;
      autoTried.current = groupId;
      const [perm, servicesOn] = await Promise.all([
        Location.getForegroundPermissionsAsync().catch(() => ({ status: 'denied' as const })),
        Location.hasServicesEnabledAsync().catch(() => false),
      ]);
      if (!alive || perm.status !== 'granted' || !servicesOn) return;
      await toggleSharing(true, { silent: true });
    })();
    return () => { alive = false; watcher.current?.remove(); watcher.current = null; };
  }, [selected?.id, session?.user.id]);

  async function toggleSharing(enabled: boolean, options?: { manual?: boolean; silent?: boolean }) {
    if (!selected || !session) return;
    const manual = options?.manual ?? true;
    const silent = options?.silent ?? false;
    setTrackingBusy(true);
    try {
      if (enabled) {
        const servicesOn = await Location.hasServicesEnabledAsync().catch(() => true);
        if (!servicesOn) { if (!silent) showError('Aktifkan GPS / Layanan Lokasi di pengaturan HP terlebih dahulu.'); return; }
        const permission = silent
          ? await Location.getForegroundPermissionsAsync()
          : await Location.requestForegroundPermissionsAsync();
        if (permission.status !== 'granted') { if (!silent) showError('Izin lokasi diperlukan untuk mulai berbagi. Buka Izin lokasi di bawah untuk mengaktifkan.'); return; }
        localStorage.removeItem(PAUSED_KEY_PREFIX + selected.id);
        const groupId = selected.id;
        const userId = session.user.id;
        const publish = async (position: Location.LocationObject) => {
          if (position.coords.accuracy !== null && position.coords.accuracy > 350) return;
          const { battery_pct, battery_charging } = await currentBatteryInfo();
          const speed_kmh = position.coords.speed !== null && position.coords.speed >= 0 ? Math.round(position.coords.speed * 3.6) : null;
          const payload = {
            group_id: groupId, user_id: userId,
            latitude: position.coords.latitude, longitude: position.coords.longitude,
            updated_at: new Date(position.timestamp).toISOString(),
          };
          const extra = { ...(battery_pct !== null ? { battery_pct, battery_charging } : {}), ...(speed_kmh !== null ? { speed_kmh } : {}) };
          let { error } = await supabase.from('locations').upsert((Object.keys(extra).length ? { ...payload, ...extra } : payload) as Record<string, unknown>);
          if (error && Object.keys(extra).length) ({ error } = await supabase.from('locations').upsert(payload));
          if (error) throw error;
          refresh(groupId);
        };
        const initialPosition = await Promise.race([
          Location.getCurrentPositionAsync({ accuracy: Location.Accuracy.Balanced }).catch(() => null),
          new Promise<null>(resolve => setTimeout(() => resolve(null), 6000)),
        ]) || await Location.getLastKnownPositionAsync().catch(() => null);
        if (initialPosition && Date.now() - initialPosition.timestamp < 120_000) await publish(initialPosition);
        if (await TaskManager.isAvailableAsync()) {
          const backgroundPermission = silent
            ? await Location.getBackgroundPermissionsAsync().catch(() => ({ status: 'denied' as const }))
            : await Location.requestBackgroundPermissionsAsync().catch(() => ({ status: 'denied' as const }));
          if (backgroundPermission.status === 'granted') {
            localStorage.setItem(TRACKING_GROUP_KEY, groupId);
            try {
              await Location.startLocationUpdatesAsync(LOCATION_TASK, {
                accuracy: Location.Accuracy.Balanced,
                timeInterval: 10000,
                distanceInterval: 10,
                deferredUpdatesInterval: 0,
                deferredUpdatesDistance: 0,
                foregroundService: {
                  notificationTitle: 'SoulMaps',
                  notificationBody: 'Lokasi aktif',
                  notificationColor: '#0D9488',
                  killServiceOnDestroy: false,
                },
              });
              setBackgroundSharing(true);
            } catch {
              localStorage.removeItem(TRACKING_GROUP_KEY);
            }
          }
        }
        if (!localStorage.getItem(TRACKING_GROUP_KEY)) {
          watcher.current = await Location.watchPositionAsync({ accuracy: Location.Accuracy.High, timeInterval: 5000, distanceInterval: 10 }, position => {
            publish(position).catch(error => { if (!silent) showError(String(error)); });
          });
        }
        setSharing(true);
      } else {
        if (manual) localStorage.setItem(PAUSED_KEY_PREFIX + selected.id, '1');
        watcher.current?.remove(); watcher.current = null;
        if (await Location.hasStartedLocationUpdatesAsync(LOCATION_TASK)) await Location.stopLocationUpdatesAsync(LOCATION_TASK);
        localStorage.removeItem(TRACKING_GROUP_KEY);
        setSharing(false); setBackgroundSharing(false);
        const { error } = await supabase.from('locations').delete().eq('group_id', selected.id).eq('user_id', session.user.id);
        if (error) showError(`Pelacakan berhenti, tetapi lokasi terakhir belum terhapus dari server: ${error.message}`);
        await refresh(selected.id);
      }
    } catch (error) {
      if (!silent) showError(String(error));
    } finally {
      setTrackingBusy(false);
    }
  }

  return { sharing, backgroundSharing, trackingBusy, toggleSharing };
}
