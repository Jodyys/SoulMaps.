import * as Battery from 'expo-battery';
import * as Location from 'expo-location';
import * as TaskManager from 'expo-task-manager';
import { supabase } from './supabase';

export const LOCATION_TASK = 'kabarin-location';
export const TRACKING_GROUP_KEY = 'kabarin-tracking-group';

export async function currentBatteryInfo(): Promise<{ battery_pct: number | null; battery_charging: boolean | null }> {
  try {
    const [level, state] = await Promise.all([Battery.getBatteryLevelAsync(), Battery.getBatteryStateAsync()]);
    return {
      battery_pct: level >= 0 ? Math.round(level * 100) : null,
      battery_charging: state === Battery.BatteryState.CHARGING || state === Battery.BatteryState.FULL,
    };
  } catch {
    return { battery_pct: null, battery_charging: null };
  }
}

TaskManager.defineTask<{ locations: Location.LocationObject[] }>(LOCATION_TASK, async ({ data, error }) => {
  if (error || !data?.locations?.length) {
    if (error) console.error('Location task:', error.message);
    return;
  }
  const groupId = localStorage.getItem(TRACKING_GROUP_KEY);
  if (!groupId) return;
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return;
  const latest = data.locations[data.locations.length - 1];
  // Ignore coarse cell-tower jumps (>100m accuracy) that create fake straight lines at trip start
  if (typeof latest.coords.accuracy === 'number' && latest.coords.accuracy > 100) return;
  const { battery_pct, battery_charging } = await currentBatteryInfo();
  const speed_kmh = latest.coords.speed !== null && latest.coords.speed >= 0 ? Math.round(latest.coords.speed * 3.6) : null;
  const payload = {
    group_id: groupId,
    user_id: user.id,
    latitude: latest.coords.latitude,
    longitude: latest.coords.longitude,
    updated_at: new Date(latest.timestamp).toISOString(),
  };
  const extra = { ...(battery_pct !== null ? { battery_pct, battery_charging } : {}), ...(speed_kmh !== null ? { speed_kmh } : {}) };
  const { error: uploadError } = await supabase.from('locations').upsert((Object.keys(extra).length ? { ...payload, ...extra } : payload) as Record<string, unknown>);
  if (uploadError && Object.keys(extra).length) {
    const { error: fallbackError } = await supabase.from('locations').upsert(payload);
    if (fallbackError) console.error('Location upload:', fallbackError.message);
  } else if (uploadError) {
    console.error('Location upload:', uploadError.message);
  }
});
