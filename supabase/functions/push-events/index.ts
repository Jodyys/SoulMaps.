import { createClient } from 'npm:@supabase/supabase-js@2';
import { pingPushMessage, pushMessage, sosPushMessage } from './message.mjs';
import { sendFcmMessages } from './fcm.mjs';

const url = Deno.env.get('SUPABASE_URL');
const serviceKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY');
const webhookSecret = Deno.env.get('WEBHOOK_SECRET');
const expoAccessToken = Deno.env.get('EXPO_ACCESS_TOKEN');
const firebaseServiceAccount = Deno.env.get('FIREBASE_SERVICE_ACCOUNT');

async function timingSafeSecretEqual(provided: string | null, expected: string): Promise<boolean> {
  if (!provided) return false;
  const enc = new TextEncoder();
  const [a, b] = await Promise.all([
    crypto.subtle.digest('SHA-256', enc.encode(provided)),
    crypto.subtle.digest('SHA-256', enc.encode(expected)),
  ]);
  const ua = new Uint8Array(a);
  const ub = new Uint8Array(b);
  let diff = 0;
  for (let i = 0; i < ua.length; i++) diff |= ua[i] ^ ub[i];
  return diff === 0;
}

Deno.serve(async request => {
  console.info('Push webhook invoked', { method: request.method });
  if (request.method !== 'POST') return new Response('Method not allowed', { status: 405 });
  if (!webhookSecret || !(await timingSafeSecretEqual(request.headers.get('x-webhook-secret'), webhookSecret))) {
    console.warn('Push webhook rejected: secret missing or mismatched');
    return new Response('Unauthorized', { status: 401 });
  }
  if (!url || !serviceKey || (!expoAccessToken && !firebaseServiceAccount)) {
    console.error('Push webhook missing server configuration', { url: !!url, serviceKey: !!serviceKey, expoAccessToken: !!expoAccessToken, firebaseServiceAccount: !!firebaseServiceAccount });
    return new Response('Missing server configuration', { status: 500 });
  }

  const payload = await request.json().catch(() => null);
  console.info('Push webhook payload', { table: payload?.table, type: payload?.type });
  if (payload?.type !== 'INSERT' || payload?.schema !== 'public' || !['place_events', 'pings'].includes(payload?.table) || !Number.isSafeInteger(payload?.record?.id)) {
    return new Response('Invalid event', { status: 400 });
  }

  const db = createClient(url, serviceKey, { auth: { persistSession: false } });
  const isPing = payload.table === 'pings';
  const { data: event, error: eventError } = await db.from(isPing ? 'pings' : 'place_events')
    .select('*').eq('id', payload.record.id).maybeSingle();
  if (eventError) {
    console.error('Push event lookup failed', { table: payload.table, code: eventError.code });
    return Response.json({ error: 'event_lookup_failed', code: eventError.code }, { status: 500 });
  }
  if (!event) {
    console.warn('Push event not found', { table: payload.table });
    return new Response('Event not found', { status: 404 });
  }

  const { data: members, error: memberError } = await db.from('members').select('user_id,nickname').eq('group_id', event.group_id);
  if (memberError) return new Response('Group members unavailable', { status: 500 });
  let placeName = '';
  if (!isPing) {
    const { data: place, error: placeError } = await db.from('places').select('name').eq('id', event.place_id).eq('group_id', event.group_id).single();
    if (placeError || !place) return new Response('Place unavailable', { status: 500 });
    placeName = place.name;
  }
  let pingText = event.message;
  if (isPing && typeof pingText === 'string') {
    if (pingText.startsWith('TRIP_')) {
      const placeId = pingText.split(':')[1];
      const { data: tripPlace } = await db.from('places').select('name').eq('id', placeId).eq('group_id', event.group_id).maybeSingle();
      const destination = tripPlace?.name || 'tujuan';
      pingText = pingText.startsWith('TRIP_START:') ? `Sedang menuju ${destination}`
        : pingText.startsWith('TRIP_ARRIVED:') ? `Sudah tiba di ${destination}`
        : `Perjalanan ke ${destination} selesai`;
    } else if (pingText.startsWith('BATTERY_CHARGING:')) {
      const pct = pingText.slice('BATTERY_CHARGING:'.length).trim();
      pingText = pct ? `Mulai ngecas HP (${pct}%)` : 'Mulai ngecas HP';
    } else if (pingText.startsWith('BATTERY_LOW:')) {
      pingText = `Baterai tinggal ${pingText.slice('BATTERY_LOW:'.length).trim()}%, yuk segera di-charger!`;
    } else if (pingText.startsWith('LOW_BATTERY:')) {
      const pct = pingText.match(/\d+/)?.[0];
      pingText = pct ? `Baterai tinggal ${pct}%, yuk segera di-charger!` : 'Baterai hampir habis, yuk segera di-charger!';
    } else if (pingText.startsWith('CHECKIN_REQUEST:')) {
      pingText = 'Minta kabar: tolong konfirmasi kalau aman';
    } else if (pingText.startsWith('CHECKIN:')) {
      pingText = pingText.slice('CHECKIN:'.length).trim();
    } else if (pingText.startsWith('NO_SHOW:')) {
      const { data: missedPlace } = await db.from('places').select('name').eq('id', pingText.slice('NO_SHOW:'.length)).eq('group_id', event.group_id).maybeSingle();
      pingText = `Belum tiba di ${missedPlace?.name || 'tempat tujuan'}`;
    }
  }
  const details = {
    senderId: event.user_id,
    memberName: members?.find(member => member.user_id === event.user_id)?.nickname || 'Anggota',
    placeName,
    kind: event.kind,
    latitude: event.latitude,
    longitude: event.longitude,
    message: pingText,
  };
  let receivers = (members || []).filter(member => member.user_id !== event.user_id).map(member => member.user_id);
  if (!isPing && receivers.length) {
    const { data: preferences } = await db.from('place_alert_preferences')
      .select('user_id,arrived,left_place').eq('place_id', event.place_id).in('user_id', receivers);
    if (preferences) receivers = receivers.filter(id => {
      const setting = preferences.find(pref => pref.user_id === id);
      return !setting || (event.kind === 'arrived' ? setting.arrived : setting.left_place);
    });
  }
  if (!receivers.length) return Response.json({ sent: 0, reason: 'no_other_members' });

  const { data: registeredDevices, error: tokenError } = await db.from('push_tokens').select('user_id,token').in('user_id', receivers);
  if (tokenError) return new Response('Push tokens unavailable', { status: 500 });
  // Older installs may have both Expo and FCM tokens. Prefer FCM for the small
  // circular sender avatar and avoid delivering the same event twice.
  const fcmUsers = new Set((registeredDevices || []).filter(d => !d.token.startsWith('ExponentPushToken[')).map(d => d.user_id));
  const devices = (registeredDevices || []).filter(d => !d.token.startsWith('ExponentPushToken[') || !fcmUsers.has(d.user_id));
  if (!devices?.length) {
    console.warn('Push skipped: no registered device for the other circle members', { table: payload.table });
    return Response.json({ sent: 0, reason: 'no_registered_devices' });
  }

  // Only sign the sender's existing private avatar after confirming a receiver has opted in to push.
  // The URL is short lived and never persisted in the database or application logs.
  let avatarUrl: string | undefined;
  if (!isPing || !event.message.startsWith('SOS:')) {
    const { data: profile } = await db.from('profiles').select('avatar_path').eq('user_id', event.user_id).maybeSingle();
    if (profile?.avatar_path?.startsWith(`${event.user_id}/`)) {
      const { data: signed } = await db.storage.from('avatars').createSignedUrl(profile.avatar_path, 15 * 60);
      avatarUrl = signed?.signedUrl;
    }
  }

  let sent = 0;
  const buildMsg = (token: string) => isPing
    ? event.message.startsWith('SOS:') ? sosPushMessage(token, details) : pingPushMessage(token, { ...details, avatarUrl })
    : pushMessage(token, { ...details, avatarUrl });

  const expoDevices = devices.filter(d => d.token.startsWith('ExponentPushToken['));
  const fcmDevices = devices.filter(d => !d.token.startsWith('ExponentPushToken['));

  if (fcmDevices.length && firebaseServiceAccount) {
    const fcmResults = await sendFcmMessages(firebaseServiceAccount, fcmDevices.map(d => buildMsg(d.token)));
    for (const r of fcmResults) {
      if (r.ok) sent++;
      else {
        console.error('FCM send failed', { table: payload.table, error: r.error });
        if (r.unregistered) await db.from('push_tokens').delete().eq('token', r.token);
      }
    }
  }

  if (expoDevices.length && expoAccessToken) {
    for (let offset = 0; offset < expoDevices.length; offset += 100) {
      const batch = expoDevices.slice(offset, offset + 100);
      const response = await fetch('https://exp.host/--/api/v2/push/send', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${expoAccessToken}` },
        body: JSON.stringify(batch.map(device => buildMsg(device.token))),
      });
      if (!response.ok) {
        console.error('Expo push request failed', { status: response.status, table: payload.table });
        return Response.json({ sent, error: 'expo_request_failed', status: response.status }, { status: 502 });
      }
      const result = await response.json();
      const tickets = Array.isArray(result.data) ? result.data : [];
      if (!tickets.length) console.error('Expo push returned no tickets', { table: payload.table, errors: result.errors?.map((item: { code?: string }) => item.code) });
      for (let index = 0; index < tickets.length; index++) {
        if (tickets[index]?.status === 'ok') sent++;
        if (tickets[index]?.status === 'error') console.error('Expo push ticket failed', { table: payload.table, code: tickets[index]?.details?.error || 'unknown' });
        if (tickets[index]?.details?.error === 'DeviceNotRegistered') {
          await db.from('push_tokens').delete().eq('token', batch[index].token);
        }
      }
    }
  }
  console.info('Push event processed', { table: payload.table, receivers: receivers.length, devices: devices.length, sent });
  return Response.json({ sent, devices: devices.length });
});
