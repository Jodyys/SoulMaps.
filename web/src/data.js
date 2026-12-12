import { createClient } from '@supabase/supabase-js';

export function demoData() {
  const now = new Date().toISOString();
  return {
    groups: [{ id: 'demo', name: 'Keluarga', invite_code: 'DEMO12345', created_by: 'me' }],
    members: [{ user_id: 'me', nickname: 'Kamu' }, { user_id: 'rani', nickname: 'Rani' }],
    locations: [
      { user_id: 'me', latitude: -6.2008, longitude: 106.8165, updated_at: now },
      { user_id: 'rani', latitude: -6.2054, longitude: 106.8229, updated_at: now },
    ],
    places: [
      { id: 'home', name: 'Rumah', latitude: -6.2008, longitude: 106.8165, radius_m: 150, created_by: 'me' },
      { id: 'office', name: 'Kantor', latitude: -6.2054, longitude: 106.8229, radius_m: 150, created_by: 'me' },
    ],
    events: [
      { id: 2, user_id: 'rani', place_id: 'home', kind: 'arrived', occurred_at: now },
    ],
    routes: {
      rani: [
        { latitude: -6.212, longitude: 106.829 }, { latitude: -6.208, longitude: 106.827 },
        { latitude: -6.2054, longitude: 106.8229 },
      ],
    },
  };
}

export function connect(url, key) {
  if (!/^https:\/\/[a-z0-9-]+\.supabase\.co\/?$/i.test(url)) throw new Error('URL Supabase tidak valid.');
  if (!key.startsWith('sb_publishable_')) throw new Error('Gunakan publishable key Supabase, bukan service role key.');
  return createClient(url.replace(/\/$/, ''), key);
}

export async function loadGroups(db) {
  const { data, error } = await db.from('groups').select('id,name,invite_code,created_by').order('created_at');
  if (error) throw error;
  return data || [];
}

export async function loadGroupData(db, groupId) {
  const queries = await Promise.all([
    db.from('members').select('user_id,nickname').eq('group_id', groupId),
    db.from('locations').select('user_id,latitude,longitude,updated_at').eq('group_id', groupId),
    db.from('places').select('id,name,latitude,longitude,radius_m,created_by').eq('group_id', groupId),
    db.from('place_events').select('id,user_id,place_id,kind,occurred_at').eq('group_id', groupId).order('occurred_at', { ascending: false }).limit(20),
  ]);
  const failed = queries.find(result => result.error);
  if (failed) throw failed.error;
  return { members: queries[0].data || [], locations: queries[1].data || [], places: queries[2].data || [], events: queries[3].data || [] };
}

export async function loadRoute(db, groupId, userId) {
  const { data, error } = await db.from('location_history').select('latitude,longitude,recorded_at')
    .eq('group_id', groupId).eq('user_id', userId).order('recorded_at', { ascending: false }).limit(500);
  if (error) throw error;
  return (data || []).reverse();
}

export async function loadHistory(db, groupId, userId, from, to, maxPoints = 12000) {
  const points = [];
  for (let offset = 0; offset < maxPoints; offset += 1000) {
    const { data, error } = await db.from('location_history')
      .select('latitude,longitude,recorded_at')
      .eq('group_id', groupId).eq('user_id', userId)
      .gte('recorded_at', from).lt('recorded_at', to)
      .order('recorded_at', { ascending: true }).range(offset, offset + 999);
    if (error) throw error;
    points.push(...(data || []));
    if (!data || data.length < 1000) break;
  }
  return points;
}
