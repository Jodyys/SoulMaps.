export function pushMessage(token, { memberName, placeName, kind, avatarUrl }) {
  return {
    to: token,
    title: `${memberName} · SoulMaps`,
    body: `${kind === 'left' ? '🚶 Pergi dari' : '📍 Tiba di'} ${placeName}`,
    sound: 'default', channelId: 'places', priority: 'high',
    ...(avatarUrl ? { richContent: { image: avatarUrl } } : {}),
    data: { type: 'place', kind },
  };
}

export function sosPushMessage(token, { memberName, latitude, longitude }) {
  const hasLocation = Number.isFinite(latitude) && Number.isFinite(longitude);
  return {
    to: token,
    title: `SOS dari ${memberName}`,
    body: hasLocation ? `${memberName} meminta bantuan. Buka SoulMaps untuk lihat lokasinya.` : `${memberName} meminta bantuan. Lokasi belum tersedia.`,
    sound: 'default', channelId: 'places', priority: 'high',
    data: { type: 'sos', ...(hasLocation ? { latitude, longitude } : {}) },
  };
}

export function pingPushMessage(token, { memberName, message, avatarUrl }) {
  return {
    to: token,
    title: `${memberName} · SoulMaps`,
    body: message,
    sound: 'default', channelId: 'places', priority: 'high',
    ...(avatarUrl ? { richContent: { image: avatarUrl } } : {}),
    data: { type: 'ping' },
  };
}
