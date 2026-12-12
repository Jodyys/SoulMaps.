import { useEffect, useRef, useState } from 'react';
import * as Location from 'expo-location';
import * as TaskManager from 'expo-task-manager';
import type { LocationSubscription } from 'expo-location';
import type { Session } from '@supabase/supabase-js';
import type { Group } from '../components/types';
import { supabase } from './supabase';
import { currentBatteryInfo, LOCATION_TASK, TRACKING_GROUP_KEY } from './tracking';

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

  useEffect(() => {
    watcher.current?.remove(); watcher.current = null;
    setSharing(false); setBackgroundSharing(false);
    if (selected && localStorage.getItem(TRACKING_GROUP_KEY) === selected.id) {
      Location.hasStartedLocationUpdatesAsync(LOCATION_TASK).then(active => {
        setSharing(active); setBackgroundSharing(active);
      }).catch(() => {});
    }
    return () => { watcher.current?.remove(); watcher.current = null; };
  }, [selected?.id]);

  async function toggleSharing(enabled: boolean) {
    if (!selected || !session) return;
    setTrackingBusy(true);
    if (enabled) {
      const permission = await Location.requestForegroundPermissionsAsync();
      if (permission.status !== 'granted') { setTrackingBusy(false); return showError('Izin lokasi diperlukan untuk mulai berbagi.'); }
      try {
        const groupId = selected.id;
        const userId = session.user.id;
        const publish = async (position: Location.LocationObject) => {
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
        await publish(await Location.getCurrentPositionAsync({ accuracy: Location.Accuracy.Balanced }));
        if (await TaskManager.isAvailableAsync()) {
          const backgroundPermission = await Location.requestBackgroundPermissionsAsync();
          if (backgroundPermission.status === 'granted') {
            localStorage.setItem(TRACKING_GROUP_KEY, groupId);
            try {
              await Location.startLocationUpdatesAsync(LOCATION_TASK, {
                accuracy: Location.Accuracy.Balanced, timeInterval: 15000, distanceInterval: 30,
                foregroundService: { notificationTitle: 'SoulMaps is sharing your location', notificationBody: 'Open the app to pause sharing.' },
              });
              setBackgroundSharing(true);
            } catch (error) { localStorage.removeItem(TRACKING_GROUP_KEY); throw error; }
          }
        }
        if (!localStorage.getItem(TRACKING_GROUP_KEY)) {
          watcher.current = await Location.watchPositionAsync({ accuracy: Location.Accuracy.Balanced, timeInterval: 15000, distanceInterval: 30 }, position => {
            publish(position).catch(error => showError(String(error)));
          });
        }
        setSharing(true);
      } catch (error) { showError(String(error)); }
    } else {
      watcher.current?.remove(); watcher.current = null;
      try {
        if (await Location.hasStartedLocationUpdatesAsync(LOCATION_TASK)) await Location.stopLocationUpdatesAsync(LOCATION_TASK);
      } catch (error) { setTrackingBusy(false); return showError(String(error)); }
      localStorage.removeItem(TRACKING_GROUP_KEY);
      setSharing(false); setBackgroundSharing(false);
      const { error } = await supabase.from('locations').delete().eq('group_id', selected.id).eq('user_id', session.user.id);
      if (error) showError(`Pelacakan berhenti, tetapi lokasi terakhir belum terhapus dari server: ${error.message}`);
      const { error: historyError } = await supabase.from('location_history').delete().eq('group_id', selected.id).eq('user_id', session.user.id);
      if (historyError) showError(`Riwayat lokasimu belum terhapus dari server: ${historyError.message}`);
      clearOwnRoute();
      await refresh(selected.id);
    }
    setTrackingBusy(false);
  }

  return { sharing, backgroundSharing, trackingBusy, toggleSharing };
}
