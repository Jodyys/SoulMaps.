import test from 'node:test';
import assert from 'node:assert/strict';
import { pingPushMessage, pushMessage, sosPushMessage } from './message.mjs';

test('place alert includes title/body and conversation data', () => {
  const msg = pushMessage('ExponentPushToken[abc]', {
    senderId: 'user-1',
    memberName: 'Mela',
    placeName: 'Rumah Bubub',
    kind: 'arrived',
    avatarUrl: 'https://example.com/mela.jpg',
  });
  assert.equal(msg.title, 'Mela · SoulMaps');
  assert.equal(msg.body, 'Tiba di Rumah Bubub');
  assert.equal(msg.data.soulmapsStyle, 'conversation');
  assert.equal(msg.richContent, undefined);
  assert.equal(msg.data.avatarUrl, 'https://example.com/mela.jpg');
});

test('SOS alert keeps standard high-priority alert payload', () => {
  const msg = sosPushMessage('ExponentPushToken[abc]', { memberName: 'Jody', latitude: -6.2, longitude: 106.8 });
  assert.equal(msg.title, 'SOS · Jody');
  assert.equal(msg.data.type, 'sos');
});

test('quick note alert includes title/body and conversation data', () => {
  const msg = pingPushMessage('ExponentPushToken[abc]', {
    senderId: 'user-2',
    memberName: 'Jody',
    message: 'Sayang kamu!',
    avatarUrl: 'https://example.com/jody.jpg',
  });
  assert.equal(msg.title, 'Jody · SoulMaps');
  assert.equal(msg.body, 'Sayang kamu!');
  assert.equal(msg.data.soulmapsStyle, 'conversation');
  assert.equal(msg.richContent, undefined);
  assert.equal(msg.data.avatarUrl, 'https://example.com/jody.jpg');
});
