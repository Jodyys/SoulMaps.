export function pushMessage(token, { memberName, placeName, kind }) {
  return { to: token, title: `${memberName} · Kabarin`, body: `${kind === 'left' ? 'Meninggalkan' : 'Tiba di'} ${placeName}`, sound: 'default', channelId: 'places' };
}
