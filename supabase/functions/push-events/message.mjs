export function pushMessage(token, { memberName, placeName, kind }) {
  return {
    to: token,
    title: memberName,
    body: `${kind === 'left' ? '💨 Left' : '📍 Arrived at'} ${placeName}`,
    sound: 'default', channelId: 'places', priority: 'high',
    data: { type: 'place', kind },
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

export function pingPushMessage(token, { memberName, message }) {
  return {
    to: token,
    title: memberName,
    body: message,
    sound: 'default', channelId: 'places', priority: 'high',
    data: { type: 'ping' },
  };
}
