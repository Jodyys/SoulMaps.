export function createPlaceNotifier(showMessage) {
  let groupId = null;
  let primed = false;
  const seen = new Set();

  function announce(event, member, place) {
    const title = `${member} · Kabarin`;
    const body = `${event.kind === 'left' ? 'Meninggalkan' : 'Tiba di'} ${place}`;
    showMessage(`${member} ${body.toLowerCase()}`);
    if ('Notification' in window && Notification.permission === 'granted') {
      try { new Notification(title, { body, tag: `place-${event.id}` }); }
      catch (error) { console.warn('Browser notification unavailable:', error); }
    }
  }

  function update(nextGroupId, events, members, places, ownUserId) {
    if (nextGroupId !== groupId) { groupId = nextGroupId; primed = false; seen.clear(); }
    for (const event of events) {
      if (primed && !seen.has(event.id) && event.user_id !== ownUserId) {
        const member = members.find(item => item.user_id === event.user_id)?.nickname || 'Anggota';
        const place = places.find(item => item.id === event.place_id)?.name || 'tempat penting';
        announce(event, member, place);
      }
      seen.add(event.id);
    }
    primed = true;
  }

  async function enable(demo = false) {
    if (!('Notification' in window)) throw new Error('Browser ini tidak mendukung notifikasi.');
    const permission = Notification.permission === 'granted' ? 'granted' : await Notification.requestPermission();
    if (permission !== 'granted') throw new Error('Izin notifikasi belum diberikan.');
    if (demo) announce({ id: 'demo', kind: 'left' }, 'Rani', 'Rumah');
  }

  return { update, enable };
}
