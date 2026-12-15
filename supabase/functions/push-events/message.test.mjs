import assert from 'node:assert/strict';
import test from 'node:test';
import { pingPushMessage, pushMessage, sosPushMessage } from './message.mjs';

test('place alert uses compact Life360 format without big-picture banner', () => {
  const arrived = pushMessage('token', { memberName: 'Rani', placeName: 'Rumah', kind: 'arrived' });
  assert.equal(arrived.title, 'Rani');
  assert.equal(arrived.body, '📍 Arrived at Rumah');
  assert.equal(arrived.richContent, undefined);
  const left = pushMessage('token', { memberName: 'Rani', placeName: 'Rumah', kind: 'left' });
  assert.equal(left.body, '💨 Left Rumah');
});

test('SOS alert contains location data when available', () => {
  assert.deepEqual(sosPushMessage('token', { memberName: 'Rani', latitude: -6.2, longitude: 106.8 }).data,
    { type: 'sos', latitude: -6.2, longitude: 106.8 });
});

test('SOS alert handles unavailable location', () => {
  const alert = sosPushMessage('token', { memberName: 'Rani', latitude: null, longitude: null });
  assert.match(alert.title, /SOS/);
  assert.deepEqual(alert.data, { type: 'sos' });
});

test('quick note alert includes sender and message without big-picture banner', () => {
  const alert = pingPushMessage('ExponentPushToken[test]', { memberName: 'Rani', message: 'Sayang kamu!' });
  assert.equal(alert.title, 'Rani');
  assert.equal(alert.body, 'Sayang kamu!');
  assert.equal(alert.richContent, undefined);
  assert.equal(alert.data.type, 'ping');
});
