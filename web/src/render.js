const $ = id => document.getElementById(id);
const time = value => value ? new Date(value).toLocaleString('id-ID', { dateStyle: 'medium', timeStyle: 'short' }) : 'Belum berbagi lokasi';

function node(tag, className, text) {
  const element = document.createElement(tag);
  if (className) element.className = className;
  if (text !== undefined) element.textContent = text;
  return element;
}

function row(icon, title, subtitle, orange = false) {
  const item = node('div', 'list-row');
  item.append(node('span', `row-icon${orange ? ' orange' : ''}`, icon));
  const copy = node('div', 'row-text');
  copy.append(node('strong', '', title), node('small', '', subtitle));
  item.append(copy);
  return item;
}

export function render(state, actions) {
  const { demo, session, groups, selected, data, routeUser, sharing, draft } = state;
  const canUseGroups = demo || !!session;
  $('modeBadge').textContent = demo ? 'Mode demo' : session ? 'Akun aktif' : 'Perlu masuk';
  $('configButton').textContent = demo ? 'Hubungkan Supabase' : 'Pengaturan';
  $('notificationButton').disabled = !('Notification' in window);
  $('notificationButton').textContent = 'Notification' in window && Notification.permission === 'granted' ? 'Notifikasi aktif' : 'Aktifkan notifikasi';
  $('logoutButton').classList.toggle('hidden', !session);
  $('homeButton').classList.toggle('hidden', !demo);
  $('groupArea').classList.toggle('hidden', !canUseGroups);
  const hour = new Date().getHours();
  const greeting = hour < 11 ? 'Selamat pagi' : hour < 15 ? 'Selamat siang' : hour < 18 ? 'Selamat sore' : 'Selamat malam';
  const name = demo ? 'Kamu' : session?.user.user_metadata?.nickname || session?.user.email?.split('@')[0] || 'Kamu';
  const title = $('greetingTitle');
  const accent = node('em', '', `${name}.`);
  title.replaceChildren(document.createTextNode(`${greeting},`), node('br'), accent);
  $('greetingDate').textContent = new Intl.DateTimeFormat('id-ID', { weekday: 'long', day: 'numeric', month: 'long' }).format(new Date()).toUpperCase();
  $('mapTitle').textContent = selected?.name || (demo ? 'Keluarga' : 'Belum ada grup');
  $('groupCount').textContent = `${groups.length} grup`;
  $('memberCount').textContent = `${data.members.length} orang`;
  $('placeCount').textContent = `${data.places.length} tempat`;
  $('updatedLabel').textContent = routeUser ? `Rute ${data.members.find(member => member.user_id === routeUser)?.nickname || 'anggota'}` : demo ? 'Data contoh' : 'Diperbarui otomatis';
  $('sharingHint').textContent = demo ? 'Mode demo tidak memakai lokasi asli.' : state.sharingPending ? 'Menunggu izin dan sinyal lokasi...' : sharing ? 'Lokasi diperbarui selama tab ini terbuka.' : 'Lokasi belum dibagikan.';
  $('shareButton').textContent = demo ? sharing ? 'Aktif' : 'Coba' : state.sharingPending ? 'Menunggu...' : sharing ? 'Berhenti' : 'Mulai';
  $('shareButton').disabled = state.sharingPending;
  $('shareButton').classList.toggle('active', sharing);
  $('shareButton').setAttribute('aria-pressed', String(sharing));
  $('placeDraft').classList.toggle('hidden', !draft || !selected);
  if (draft) $('draftCoords').textContent = `${draft.latitude.toFixed(4)}, ${draft.longitude.toFixed(4)}`;

  const tabs = groups.map(group => {
    const button = node('button', `group-tab${group.id === selected?.id ? ' active' : ''}`, group.name);
    button.type = 'button';
    button.onclick = () => actions.selectGroup(group.id);
    return button;
  });
  if (selected) {
    const meta = node('div', 'group-meta');
    meta.append(node('span', '', `Kode: ${selected.invite_code}`));
    const owner = selected.created_by === (demo ? 'me' : session?.user.id);
    const button = node('button', 'text-button', owner ? 'Ganti kode' : 'Keluar grup');
    button.type = 'button';
    button.onclick = owner ? actions.rotateCode : actions.leaveGroup;
    meta.append(button);
    tabs.push(meta);
  }
  $('groupTabs').replaceChildren(...tabs);

  const people = data.members.map((member, index) => {
    const point = data.locations.find(location => location.user_id === member.user_id);
    const button = node('button', `member-card${routeUser === member.user_id ? ' selected' : ''}`);
    button.type = 'button';
    const avatar = node('span', `avatar${index ? ' alt' : ''}`);
    if (state.avatars[member.user_id]) { const image = node('img'); image.src = state.avatars[member.user_id]; image.alt = ''; avatar.append(image); }
    else avatar.textContent = member.nickname.slice(0, 1).toUpperCase();
    const copy = node('span', 'member-copy');
    copy.append(node('strong', '', member.nickname), node('small', '', time(point?.updated_at)));
    button.append(avatar, copy, node('span', `pill${point ? '' : ' offline'}`, point ? 'Di peta' : 'Jeda'));
    button.title = 'Klik untuk melihat atau menutup rute terbaru';
    button.onclick = () => actions.selectRoute(member.user_id);
    return button;
  });
  $('memberList').replaceChildren(...(people.length ? people : [node('p', 'empty', 'Belum ada anggota.') ]));

  const places = data.places.map(place => {
    const item = row('⌂', place.name, `Radius ${place.radius_m} meter`);
    if (place.created_by === (demo ? 'me' : session?.user.id)) {
      const end = node('span', 'row-end');
      const remove = node('button', 'text-button', 'Hapus');
      remove.type = 'button';
      remove.onclick = () => actions.removePlace(place.id);
      end.append(remove);
      item.append(end);
    }
    return item;
  });
  $('placeList').replaceChildren(...(places.length ? places : [node('p', 'empty', 'Klik peta untuk menambah tempat pertama.') ]));

  const events = data.events.map(event => {
    const member = data.members.find(person => person.user_id === event.user_id)?.nickname || 'Anggota';
    const place = data.places.find(item => item.id === event.place_id)?.name || 'tempat penting';
    return row(event.kind === 'arrived' ? '↘' : '↗', `${member} ${event.kind === 'arrived' ? 'tiba di' : 'pergi dari'} ${place}`, time(event.occurred_at), true);
  });
  $('eventList').replaceChildren(...(events.length ? events : [node('p', 'empty', 'Belum ada aktivitas tempat.') ]));
}
