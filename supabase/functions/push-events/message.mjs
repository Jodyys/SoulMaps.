export function pushMessage(token, { memberName, placeName, kind }) {
  return {
    to: token,
    title: `${memberName} · SoulMaps`,
    body: kind === 'left' ? `💨 Left ${placeName}` : `📍 Arrived at ${placeName}`,
    sound: 'default',
    channelId: 'places',
  };
}
