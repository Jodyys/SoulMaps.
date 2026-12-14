import assert from 'node:assert/strict';
import test from 'node:test';
import { pingPushMessage, pushMessage, sosPushMessage } from './message.mjs';

test('place alert contains member and place', () => {
  assert.match(pushMessage('token', { memberName: 'Rani', placeName: 'Rumah', kind: 'arrived' }).body, /Tiba di Rumah/);
  assert.deepEqual(pushMessage('token', { memberName: 'Rani', placeName: 'Rumah', kind: 'arrived', avatarUrl: 'https://example.com/photo' }).richContent, { image: 'https://example.com/photo' });
});

test('SOS alert contains location data when available', () => {
  assert.deepEqual(sosPushMessage('token', { memberName: 'Rani', latitude: -6.2, longitude: 106.8 }).data,
    { type: 'sos', latitude: -6.2, longitude: 106.8 });
});

test('SOS alert states when location is unavailable', () => {
  const alert = sosPushMessage('token', { memberName: 'Rani', latitude: null, longitude: null });
  assert.match(alert.body, /Lokasi belum tersedia/);
  assert.deepEqual(alert.data, { type: 'sos' });
});

test('quick note alert includes sender and message', () => {
  const alert = pingPushMessage('ExponentPushToken[test]', { memberName: 'Rani', message: '❤️ Sayang kamu!' });
  assert.match(alert.title, /Rani/);
  assert.equal(alert.body, '❤️ Sayang kamu!');
  assert.equal(alert.data.type, 'ping');
});

test('quick note includes a temporary image only when available', () => {
  const base = { memberName: 'Rani', message: 'Hati-hati ya!' };
  assert.equal(pingPushMessage('token', base).richContent, undefined);
  assert.deepEqual(pingPushMessage('token', { ...base, avatarUrl: 'https://example.com/signed-photo' }).richContent,
    { image: 'https://example.com/signed-photo' });
});
