import assert from 'node:assert/strict';
import test from 'node:test';
import { pushMessage } from './message.mjs';

test('Expo receives the member and place in an arrival notification', () => {
  assert.deepEqual(pushMessage('ExpoPushToken[device]', { memberName: 'Rani', placeName: 'Rumah', kind: 'arrived' }), {
    to: 'ExpoPushToken[device]', title: 'Rani · SoulMaps', body: '📍 Arrived at Rumah',
    sound: 'default', channelId: 'places',
  });
});

test('Expo receives a departure notification', () => {
  assert.equal(pushMessage('token', { memberName: 'Rani', placeName: 'Rumah', kind: 'left' }).body, '💨 Left Rumah');
});
