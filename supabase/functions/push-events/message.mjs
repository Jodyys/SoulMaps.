export function pushMessage(token, { senderId, memberName, placeName, kind, avatarUrl }) {
  const text = `${kind === 'left' ? '💨 Left' : '📍 Arrived at'} ${placeName}`;
  return {
    to: token,
    title: `${memberName} · SoulMaps`,
    body: text,
    sound: 'default',
    priority: 'high',
    channelId: 'places',
    ...(avatarUrl ? { richContent: { image: avatarUrl } } : {}),
    data: {
      soulmapsStyle: 'conversation',
      type: 'place',
      kind,
      channelId: 'places',
      senderId: senderId || memberName,
      senderName: memberName,
      body: text,
      ...(avatarUrl ? { avatarUrl } : {}),
    },
  };
}

export function sosPushMessage(token, { memberName, latitude, longitude }) {
  const hasLocation = Number.isFinite(latitude) && Number.isFinite(longitude);
  return {
    to: token,
    title: `SOS · ${memberName}`,
    body: hasLocation ? `${memberName} needs help right now. Open SoulMaps to view location.` : `${memberName} needs help right now.`,
    sound: 'default', channelId: 'places', priority: 'high',
    data: { type: 'sos', ...(hasLocation ? { latitude, longitude } : {}) },
  };
}

export function pingPushMessage(token, { senderId, memberName, message, avatarUrl }) {
  return {
    to: token,
    title: `${memberName} · SoulMaps`,
    body: message,
    sound: 'default',
    priority: 'high',
    channelId: 'places',
    ...(avatarUrl ? { richContent: { image: avatarUrl } } : {}),
    data: {
      soulmapsStyle: 'conversation',
      type: 'ping',
      channelId: 'places',
      senderId: senderId || memberName,
      senderName: memberName,
      body: message,
      ...(avatarUrl ? { avatarUrl } : {}),
    },
  };
}
