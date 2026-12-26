import * as Battery from 'expo-battery';
import * as Location from 'expo-location';
import * as TaskManager from 'expo-task-manager';
import { supabase } from './supabase';

export const LOCATION_TASK = 'kabarin-location';
export const TRACKING_GROUP_KEY = 'kabarin-tracking-group';
export const POSITION_FRESH_MS = 2 * 60 * 60_000;
const CHARGING_STATE_PREFIX = 'soulmaps:was-charging:';
const CHARGING_PING_AT_PREFIX = 'soulmaps:charging-ping-at:';
const LOW_BAT_KEY_PREFIX = 'soulmaps-low-bat:';

export async function reportBatteryTransition(
  groupId: string,
  userId: string,
  battery_pct: number | null,
  battery_charging: boolean | null,
) {
  if (battery_pct === null || battery_charging === null) return;
  const stateKey = CHARGING_STATE_PREFIX + groupId;
  const prev = localStorage.getItem(stateKey);
  localStorage.setItem(stateKey, battery_charging ? '1' : '0');

  if (battery_charging) {
    // Reset low-battery cooldown so if it drops <= 15% again later, it alerts again.
    localStorage.removeItem(LOW_BAT_KEY_PREFIX + groupId);
    if (prev === '0' && battery_pct < 95) {
      const tsKey = CHARGING_PING_AT_PREFIX + groupId;
      const lastAt = Number(localStorage.getItem(tsKey) || '0');
      if (Date.now() - lastAt > 10 * 60_000) {
        const { data: existing } = await supabase
          .from('pings')
          .select('id')
          .eq('group_id', groupId)
          .eq('user_id', userId)
          .or('message.like.BATTERY_CHARGING:%,message.like.Mulai ngecas HP%')
          .gte('created_at', new Date(Date.now() - 10 * 60_000).toISOString())
          .limit(1);
        if (existing && existing.length > 0) {
          localStorage.setItem(tsKey, String(Date.now()));
          return;
        }
        const { error } = await supabase.from('pings').insert({
          group_id: groupId,
          user_id: userId,
          message: `Mulai ngecas HP (${battery_pct}%)`,
        });
        if (!error) localStorage.setItem(tsKey, String(Date.now()));
      }
    }
    return;
  }

  if (battery_pct <= 15) {
    const lowKey = LOW_BAT_KEY_PREFIX + groupId;
    const lastSent = Number(localStorage.getItem(lowKey) || '0');
    if (Date.now() - lastSent > 2 * 3600_000) {
      const { data: existing } = await supabase
        .from('pings')
        .select('id')
        .eq('group_id', groupId)
        .eq('user_id', userId)
        .like('message', 'BATTERY_LOW:%')
        .gte('created_at', new Date(Date.now() - 30 * 60_000).toISOString())
        .limit(1);
      if (existing && existing.length > 0) {
        localStorage.setItem(lowKey, String(Date.now()));
        return;
      }
      const { error } = await supabase.from('pings').insert({
        group_id: groupId,
        user_id: userId,
        message: `BATTERY_LOW:${battery_pct}`,
      });
      if (!error) localStorage.setItem(lowKey, String(Date.now()));
    }
  }
}

export function isPositionFresh(updatedAt?: string | null, now = Date.now(), maxAgeMs = POSITION_FRESH_MS) {
  if (!updatedAt) return false;
  const parsed = Date.parse(updatedAt);
  if (!Number.isFinite(parsed)) return false;
  return now - parsed < maxAgeMs;
}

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

async function resolveUserId(): Promise<string | null> {
  try {
    const { data: { session } } = await supabase.auth.getSession();
    if (session?.user?.id) {
      const expiresAtMs = (session.expires_at ?? 0) * 1000;
      if (expiresAtMs > 0 && expiresAtMs < Date.now() + 60_000) {
        const { data: refreshed } = await supabase.auth.refreshSession().catch(() => ({ data: { session: null } }));
        if (refreshed?.session?.user?.id) return refreshed.session.user.id;
      }
      return session.user.id;
    }
  } catch {}
  try {
    const { data: refreshed } = await supabase.auth.refreshSession();
    if (refreshed?.session?.user?.id) return refreshed.session.user.id;
  } catch {}
  try {
    const { data: { user } } = await supabase.auth.getUser();
    return user?.id ?? null;
  } catch {
    return null;
  }
}

async function upsertLocation(payload: Record<string, unknown>, extra: Record<string, unknown>) {
  const full = Object.keys(extra).length ? { ...payload, ...extra } : payload;
  const { error } = await supabase.from('locations').upsert(full);
  if (!error) return null;
  if (Object.keys(extra).length) {
    const { error: fallbackError } = await supabase.from('locations').upsert(payload);
    return fallbackError;
  }
  return error;
}

TaskManager.defineTask<{ locations: Location.LocationObject[] }>(LOCATION_TASK, async ({ data, error }) => {
  if (error || !data?.locations?.length) {
    if (error) {
      localStorage.setItem('soulmaps-bg-err', `task:${error.message}`);
      console.error('Location task:', error.message);
    }
    return;
  }
  const groupId = localStorage.getItem(TRACKING_GROUP_KEY);
  if (!groupId) return;
  const userId = await resolveUserId();
  if (!userId) {
    localStorage.setItem('soulmaps-bg-err', 'auth:no-user');
    return;
  }
  const precise = data.locations.filter(loc => typeof loc.coords.accuracy !== 'number' || loc.coords.accuracy <= 350);
  const acceptable = precise.length ? precise : data.locations.filter(loc => typeof loc.coords.accuracy !== 'number' || loc.coords.accuracy <= 1000);
  const latest = acceptable[acceptable.length - 1] ?? data.locations[data.locations.length - 1];
  if (!latest) return;
  const { battery_pct, battery_charging } = await currentBatteryInfo();
  const speed_kmh = latest.coords.speed !== null && latest.coords.speed >= 0 ? Math.round(latest.coords.speed * 3.6) : null;
  const payload = {
    group_id: groupId,
    user_id: userId,
    latitude: latest.coords.latitude,
    longitude: latest.coords.longitude,
    updated_at: new Date().toISOString(),
  };
  const extra = { ...(battery_pct !== null ? { battery_pct, battery_charging } : {}), ...(speed_kmh !== null ? { speed_kmh } : {}) };
  let uploadError = await upsertLocation(payload, extra);
  if (uploadError) {
    await supabase.auth.refreshSession().catch(() => {});
    await new Promise(resolve => setTimeout(resolve, 1500));
    uploadError = await upsertLocation(payload, extra);
  }
  if (uploadError) {
    localStorage.setItem('soulmaps-bg-err', `upload:${uploadError.message}`);
    console.error('Location upload:', uploadError.message);
  } else {
    localStorage.setItem('soulmaps-bg-last-ok', String(Date.now()));
    localStorage.removeItem('soulmaps-bg-err');
    await reportBatteryTransition(groupId, userId, battery_pct, battery_charging).catch(() => {});
  }
});
