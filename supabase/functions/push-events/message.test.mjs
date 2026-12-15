import assert from 'node:assert/strict';
import test from 'node:test';
import { pingPushMessage, pushMessage, sosPushMessage } from './message.mjs';

test('place alert uses native Life360 conversation data payload', () => {
  const arrived = pushMessage('token', { senderId: 'u1', memberName: 'Mela', placeName: 'Rumah Mela', kind: 'arrived', avatarUrl: 'https://example.com/a.jpg' });
  assert.equal(arrived.title, undefined);
  assert.equal(arrived.data.soulmapsStyle, 'conversation');
  assert.equal(arrived.data.senderId, 'u1');
  assert.equal(arrived.data.senderName, 'Mela');
  assert.equal(arrived.data.body, '📍 Arrived at Rumah Mela');
  assert.equal(arrived.data.avatarUrl, 'https://example.com/a.jpg');
  const left = pushMessage('token', { senderId: 'u1', memberName: 'Mela', placeName: 'Rumah Mela', kind: 'left' });
  assert.equal(left.data.body, '💨 Left Rumah Mela');
});

test('SOS alert keeps standard high-priority alert payload', () => {
  const alert = sosPushMessage('token', { memberName: 'Rani', latitude: -6.2, longitude: 106.8 });
  assert.match(alert.title, /SOS/);
  assert.deepEqual(alert.data, { type: 'sos', latitude: -6.2, longitude: 106.8 });
});

test('quick note alert uses native conversation data payload', () => {
  const alert = pingPushMessage('ExponentPushToken[test]', { senderId: 'u2', memberName: 'Jody', message: 'Sayang kamu!', avatarUrl: 'https://example.com/j.jpg' });
  assert.equal(alert.title, undefined);
  assert.equal(alert.data.soulmapsStyle, 'conversation');
  assert.equal(alert.data.senderName, 'Jody');
  assert.equal(alert.data.body, 'Sayang kamu!');
  assert.equal(alert.data.avatarUrl, 'https://example.com/j.jpg');
});
