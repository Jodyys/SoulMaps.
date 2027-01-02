import { useEffect, useRef, useState } from 'react';
import { AppState } from 'react-native';
import * as Location from 'expo-location';
import * as TaskManager from 'expo-task-manager';
import type { LocationSubscription } from 'expo-location';
import type { Session } from '@supabase/supabase-js';
import type { Group } from '../components/types';
import { supabase } from './supabase';
import { currentBatteryInfo, LOCATION_TASK, reportBatteryTransition, TRACKING_GROUP_KEY } from './tracking';

const PAUSED_KEY_PREFIX = 'soulmaps-sharing-paused:';
const PAUSE_UNTIL_PREFIX = 'soulmaps-pause-until:';

export function useLocationSharing(
  selected: Group | null,
  session: Session | null,
  refresh: (groupId: string) => Promise<void>,
  showError: (message: string) => void,
) {
  const [sharing, setSharing] = useState(false);
  const [backgroundSharing, setBackgroundSharing] = useState(false);
  const [trackingBusy, setTrackingBusy] = useState(false);
  const watcher = useRef<LocationSubscription | null>(null);
  const watcherGeneration = useRef(0);

  async function publishPosition(groupId: string, userId: string, position: Location.LocationObject) {
    if (position.coords.accuracy !== null && position.coords.accuracy > 350) return;
    const { battery_pct, battery_charging } = await currentBatteryInfo();
    const speed_kmh = position.coords.speed !== null && position.coords.speed >= 0 ? Math.round(position.coords.speed * 3.6) : null;
    const payload = {
      group_id: groupId, user_id: userId,
      latitude: position.coords.latitude, longitude: position.coords.longitude,
      updated_at: new Date().toISOString(),
    };
    const extra = { ...(battery_pct !== null ? { battery_pct, battery_charging } : {}), ...(speed_kmh !== null ? { speed_kmh } : {}) };
    let { error } = await supabase.from('locations').upsert((Object.keys(extra).length ? { ...payload, ...extra } : payload) as Record<string, unknown>);
    if (error && Object.keys(extra).length) ({ error } = await supabase.from('locations').upsert(payload));
    if (error) throw error;
    reportBatteryTransition(groupId, userId, battery_pct, battery_charging).catch(() => {});
    void refresh(groupId);
  }

  async function startForegroundWatcher(groupId: string, userId: string, silent: boolean) {
    const generation = ++watcherGeneration.current;
    watcher.current?.remove();
    watcher.current = null;
    try {
      const subscription = await Location.watchPositionAsync(
        { accuracy: Location.Accuracy.High, timeInterval: 5000, distanceInterval: 10 },
        position => {
          if (watcherGeneration.current !== generation) return;
          publishPosition(groupId, userId, position).catch(error => { if (!silent) showError(String(error)); });
        },
      );
      if (watcherGeneration.current !== generation) subscription.remove();
      else watcher.current = subscription;
    } catch (error) {
      if (!silent) showError(`Pemantau lokasi gagal dimulai: ${String(error)}`);
    }
  }

  async function publishOnce(groupId: string, userId: string) {
    const servicesOn = await Location.hasServicesEnabledAsync().catch(() => true);
    if (!servicesOn) { await toggleSharing(false, { manual: false, silent: true }); return; }
    // Balanced uses Google Fused Wi-Fi location, resolving in <1s indoors even in Airplane Mode + Wi-Fi.
    const pos = await Promise.race([
      Location.getCurrentPositionAsync({ accuracy: Location.Accuracy.Balanced }).catch(() => null),
      new Promise<null>(resolve => setTimeout(() => resolve(null), 6000)),
    ]) || await Location.getLastKnownPositionAsync().catch(() => null);
    if (pos) await publishPosition(groupId, userId, pos);
  }

  async function ensureBackgroundTracking(groupId: string, silent: boolean) {
    if (!(await TaskManager.isAvailableAsync().catch(() => false))) {
      setBackgroundSharing(false);
      return false;
    }
    const backgroundPermission = silent
      ? await Location.getBackgroundPermissionsAsync().catch(() => ({ status: 'denied' as const }))
      : await Location.requestBackgroundPermissionsAsync().catch(() => ({ status: 'denied' as const }));
    if (backgroundPermission.status !== 'granted') {
      setBackgroundSharing(false);
      return false;
    }
    const TRACKING_CFG_KEY = 'soulmaps-tracking-cfg-v7';
    const isRunning = await Location.hasStartedLocationUpdatesAsync(LOCATION_TASK).catch(() => false);
    const alreadyRunning = localStorage.getItem(TRACKING_GROUP_KEY) === groupId
      && localStorage.getItem(TRACKING_CFG_KEY) === '1'
      && isRunning;
    if (alreadyRunning) {
      setBackgroundSharing(true);
      return true;
    }
    if (isRunning) {
      await Location.stopLocationUpdatesAsync(LOCATION_TASK).catch(() => {});
    }
    localStorage.setItem(TRACKING_GROUP_KEY, groupId);
    localStorage.setItem(TRACKING_CFG_KEY, '1');
    const baseOptions: Location.LocationTaskOptions = {
      accuracy: Location.Accuracy.High,
      timeInterval: 10000,
      distanceInterval: 0,
      deferredUpdatesInterval: 0,
      deferredUpdatesDistance: 0,
      pausesUpdatesAutomatically: false,
      showsBackgroundLocationIndicator: true,
    };
    try {
      await Location.startLocationUpdatesAsync(LOCATION_TASK, {
        ...baseOptions,
        foregroundService: {
          notificationTitle: 'Soulmaps',
          notificationBody: 'Berbagi lokasi aktif',
          notificationColor: '#0D9488',
          killServiceOnDestroy: false,
        },
      });
      localStorage.removeItem('soulmaps-bg-err');
      setBackgroundSharing(true);
      return true;
    } catch (firstErr) {
      try {
        await Location.startLocationUpdatesAsync(LOCATION_TASK, baseOptions);
        localStorage.setItem('soulmaps-bg-err', `fg-fallback:${String(firstErr)}`);
        setBackgroundSharing(true);
        return true;
      } catch (secondErr) {
        localStorage.setItem('soulmaps-bg-err', String(secondErr || firstErr));
        localStorage.removeItem(TRACKING_GROUP_KEY);
        setBackgroundSharing(false);
        return false;
      }
    }
  }

  useEffect(() => {
    if (!selected || !session || !sharing) return;
    const sub = AppState.addEventListener('change', state => {
      if (state === 'active') {
        publishOnce(selected.id, session.user.id).catch(() => {});
        startForegroundWatcher(selected.id, session.user.id, true).catch(() => {});
        ensureBackgroundTracking(selected.id, true).catch(() => {});
      }
    });
    const timer = setInterval(() => {
      if (AppState.currentState === 'active') publishOnce(selected.id, session.user.id).catch(() => {});
    }, 45_000);
    return () => { sub.remove(); clearInterval(timer); };
  }, [selected?.id, session?.user.id, sharing]);

  useEffect(() => {
    if (!selected || !session || sharing || trackingBusy) return;
    const sub = AppState.addEventListener('change', async state => {
      if (state !== 'active') return;
      const pauseUntil = Number(localStorage.getItem(PAUSE_UNTIL_PREFIX + selected.id) || '0');
      if (pauseUntil > Date.now()) return;
      if (pauseUntil > 0) localStorage.removeItem(PAUSE_UNTIL_PREFIX + selected.id);
      const [permission, servicesOn] = await Promise.all([
        Location.getForegroundPermissionsAsync().catch(() => ({ status: 'denied' as const })),
        Location.hasServicesEnabledAsync().catch(() => false),
      ]);
      if (permission.status === 'granted' && servicesOn) void toggleSharing(true, { silent: true });
    });
    return () => sub.remove();
  }, [selected?.id, session?.user.id, sharing, trackingBusy]);

  useEffect(() => {
    let alive = true;
    watcherGeneration.current++;
    watcher.current?.remove(); watcher.current = null;
    setSharing(false); setBackgroundSharing(false);
    if (!selected || !session) return () => { alive = false; };
    const groupId = selected.id;
    const userId = session.user.id;
    void (async () => {
      const active = localStorage.getItem(TRACKING_GROUP_KEY) === groupId
        && await Location.hasStartedLocationUpdatesAsync(LOCATION_TASK).catch(() => false);
      if (!alive) return;
      if (active) {
        setSharing(true); setBackgroundSharing(true);
        await ensureBackgroundTracking(groupId, true);
        await startForegroundWatcher(groupId, userId, true);
        publishOnce(groupId, userId).catch(() => {});
        return;
      }
      // Respect active timed pause (Bubble Mode) and auto-resume when expired.
      const pauseUntil = Number(localStorage.getItem(PAUSE_UNTIL_PREFIX + groupId) || '0');
      if (pauseUntil > Date.now()) {
        setTimeout(() => {
          if (!alive) return;
          localStorage.removeItem(PAUSE_UNTIL_PREFIX + groupId);
          void toggleSharing(true, { silent: true });
        }, pauseUntil - Date.now());
        return;
      }
      if (pauseUntil > 0) localStorage.removeItem(PAUSE_UNTIL_PREFIX + groupId);
      // Restore sharing whenever this signed-in device opens an eligible circle.
      // Older builds could save a pause when switching circles, so clear that stale flag.
      localStorage.removeItem(PAUSED_KEY_PREFIX + groupId);
      const [perm, servicesOn] = await Promise.all([
        Location.getForegroundPermissionsAsync().catch(() => ({ status: 'denied' as const, canAskAgain: false })),
        Location.hasServicesEnabledAsync().catch(() => false),
      ]);
      if (!alive || !servicesOn) return;
      if (perm.status === 'granted') {
        await toggleSharing(true, { silent: true });
      } else if (perm.canAskAgain) {
        await toggleSharing(true, { silent: false });
      }
    })();
    return () => { alive = false; watcherGeneration.current++; watcher.current?.remove(); watcher.current = null; };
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
        const initialPosition = await Promise.race([
          Location.getCurrentPositionAsync({ accuracy: Location.Accuracy.Balanced }).catch(() => null),
          new Promise<null>(resolve => setTimeout(() => resolve(null), 6000)),
        ]) || await Location.getLastKnownPositionAsync().catch(() => null);
        if (initialPosition && Date.now() - initialPosition.timestamp < 120_000) {
          await publishPosition(groupId, userId, initialPosition).catch(error => {
            if (!silent) showError(`Lokasi belum terkirim: ${String(error)}`);
          });
        }
        await ensureBackgroundTracking(groupId, silent);
        await startForegroundWatcher(groupId, userId, silent);
        setSharing(true);
      } else {
        if (manual) localStorage.setItem(PAUSED_KEY_PREFIX + selected.id, '1');
        watcherGeneration.current++;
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
