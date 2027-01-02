import './styles.css';
import './entry.css';
import './features.css';
import './notifications.css';
import { connect, demoData, loadGroupData, loadGroups, loadRoute } from './data';
import { createFeatureController } from './featureController';
import { createPlaceNotifier } from './placeNotifications';
import { createMap } from './map';
import { render } from './render';
import { loadAvatars, uploadAvatar } from './profile';

const $ = id => document.getElementById(id);
const empty = () => ({ members: [], locations: [], places: [], events: [], routes: {} });
const demo = demoData();
let db;
let savedConfig;
try {
  const envUrl = import.meta.env.EXPO_PUBLIC_SUPABASE_URL;
  const envKey = import.meta.env.EXPO_PUBLIC_SUPABASE_PUBLISHABLE_KEY;
  savedConfig = JSON.parse(localStorage.getItem('kabarin-web-config') || 'null') ||
    (envUrl && envKey ? { url: envUrl, key: envKey } : null);
  if (savedConfig) db = connect(savedConfig.url, savedConfig.key);
} catch (error) { console.warn('Saved Supabase configuration ignored:', error); }

const state = {
  demo: !db, session: null,
  groups: db ? [] : demo.groups,
  selected: db ? null : demo.groups[0],
  data: db ? empty() : demo,
  route: [], routeUser: null, sharing: false, sharingPending: false, draft: null, avatars: {},
};
let avatarRefreshAt = 0;
let watchId = null;
let sharingGroupId = null;
let noticeTimer;
let features;

function showPage(page) {
  const dashboard = page === 'dashboard';
  $('entryFlow').classList.toggle('hidden', dashboard);
  $('app').classList.toggle('hidden', !dashboard);
  for (const name of ['welcome', 'signup', 'login']) {
    $(`${name}Page`).classList.toggle('hidden', dashboard || name !== page);
  }
  if (dashboard) requestAnimationFrame(() => { map.invalidateSize(); map.center(); });
  window.scrollTo({ top: 0, behavior: 'instant' });
}

function notice(message, error = false) {
  const box = $('notice');
  box.textContent = message;
  box.classList.toggle('error', error);
  box.classList.remove('hidden');
  clearTimeout(noticeTimer);
  noticeTimer = setTimeout(() => box.classList.add('hidden'), 5000);
}

function fail(error) { notice(error?.message || String(error), true); }
function requireLive() { if (state.demo) { notice('Ini data contoh. Hubungkan Supabase untuk memakai akun dan grup asli.'); return false; } return true; }
const placeNotifier = createPlaceNotifier(notice);

const map = createMap(point => {
  if (!state.selected || (!state.demo && !state.session)) return;
  state.draft = point;
  map.setDraft(point);
  draw();
});

const actions = {
  selectGroup: async id => {
    if (id === state.selected?.id) return;
    if (state.sharing || state.sharingPending) await stopSharing();
    state.selected = state.groups.find(group => group.id === id) || null;
    state.routeUser = null; state.route = []; state.draft = null;
    map.setDraft(null);
    if (!state.demo) await refresh();
    draw(); map.center();
  },
  selectRoute: async userId => {
    state.routeUser = state.routeUser === userId ? null : userId;
    state.route = [];
    if (state.routeUser) {
      if (state.demo) state.route = state.data.routes?.[state.routeUser] || [];
      else try { state.route = await loadRoute(db, state.selected.id, state.routeUser); } catch (error) { fail(error); }
    }
    draw();
  },
  removePlace: async id => {
    if (!window.confirm('Hapus tempat ini?')) return;
    if (state.demo) state.data.places = state.data.places.filter(place => place.id !== id);
    else {
      const { error } = await db.from('places').delete().eq('id', id);
      if (error) return fail(error);
      await refresh();
    }
    draw();
  },
  rotateCode: async () => {
    if (!window.confirm('Ganti kode undangan? Kode lama tidak berlaku lagi.')) return;
    if (state.demo) state.selected.invite_code = 'BARU12345';
    else {
      const { data, error } = await db.rpc('rotate_invite_code', { gid: state.selected.id });
      if (error) return fail(error);
      state.selected.invite_code = data;
    }
    draw(); notice('Kode undangan sudah diganti.');
  },
  leaveGroup: async () => {
    if (!window.confirm('Keluar dari grup? Lokasi dan rute milikmu di grup ini akan terhapus.')) return;
    if (!requireLive()) return;
    if (state.sharing || state.sharingPending) await stopSharing();
    const { error } = await db.rpc('leave_group', { gid: state.selected.id });
    if (error) return fail(error);
    await refreshGroups(); notice('Kamu sudah keluar dari grup.');
  },
};

function draw() {
  render(state, actions);
  map.draw(state.data, state.route, state.avatars);
  map.setDraft(state.draft);
  features?.render();
}

async function refresh() {
  if (!db || !state.session || !state.selected) return;
  const groupId = state.selected.id;
  try {
    const data = await loadGroupData(db, groupId);
    if (state.selected?.id !== groupId) return;
    state.data = data;
    if (Date.now() - avatarRefreshAt > 300_000) {
      try { state.avatars = await loadAvatars(db, data.members.map(member => member.user_id)); avatarRefreshAt = Date.now(); }
      catch (error) { console.warn('Foto profil belum tersedia:', error); }
    }
    placeNotifier.update(groupId, data.events, data.members, data.places, state.session.user.id);
    if (state.routeUser) state.route = await loadRoute(db, groupId, state.routeUser);
    draw();
  } catch (error) { fail(error); }
}

async function refreshGroups(preferredId) {
  try {
    state.groups = await loadGroups(db);
    state.selected = state.groups.find(group => group.id === (preferredId || state.selected?.id)) || state.groups[0] || null;
    state.routeUser = null; state.route = []; state.draft = null;
    state.data = empty();
    state.avatars = {}; avatarRefreshAt = 0;
    draw();
    if (state.selected) { await refresh(); map.center(); }
  } catch (error) { fail(error); }
}

async function stopSharing() {
  if (watchId !== null) navigator.geolocation.clearWatch(watchId);
  watchId = null;
  state.sharing = false;
  state.sharingPending = false;
  const groupId = sharingGroupId;
  sharingGroupId = null;
  draw();
  if (!db || !groupId || !state.session) return;
  const userId = state.session.user.id;
  const results = await Promise.all([
    db.from('locations').delete().eq('group_id', groupId).eq('user_id', userId),
    db.from('location_history').delete().eq('group_id', groupId).eq('user_id', userId),
  ]);
  const failed = results.find(result => result.error);
  if (failed) fail(new Error(`Pelacakan berhenti, tetapi data belum terhapus dari server: ${failed.error.message}`));
  if (state.selected?.id === groupId) await refresh();
}

async function startSharing() {
  if (state.demo) { state.sharing = !state.sharing; draw(); return; }
  if (state.sharingPending || state.sharing) return;
  if (!state.session || !state.selected) return notice('Masuk dan pilih grup dulu.', true);
  if (!navigator.geolocation) return notice('Browser ini tidak mendukung lokasi.', true);
  sharingGroupId = state.selected.id;
  state.sharingPending = true;
  draw();
  watchId = navigator.geolocation.watchPosition(async position => {
    const groupId = sharingGroupId;
    if (!groupId || !state.session) return;
    const { error } = await db.from('locations').upsert({
      group_id: groupId, user_id: state.session.user.id,
      latitude: position.coords.latitude, longitude: position.coords.longitude,
      updated_at: new Date(position.timestamp).toISOString(),
    });
    if (error) { fail(error); await stopSharing(); return; }
    if (sharingGroupId !== groupId) return;
    state.sharingPending = false;
    state.sharing = true;
    draw();
    void refresh();
  }, error => { fail(error); void stopSharing(); }, { enableHighAccuracy: true, maximumAge: 10_000, timeout: 20_000 });
  notice('Menunggu izin dan posisi lokasi dari browser.');
}

features = createFeatureController({ state, db, map, draw, notice, fail, startSharing, stopSharing,
  changeAvatar: async file => {
    if (state.demo) { state.avatars.me = URL.createObjectURL(file); draw(); notice('Foto contoh tampil sampai halaman dimuat ulang.'); return; }
    if (!state.session) return;
    try {
      await uploadAvatar(db, state.session.user.id, file);
      avatarRefreshAt = 0;
      state.avatars = await loadAvatars(db, state.data.members.map(member => member.user_id));
      avatarRefreshAt = Date.now();
      draw(); notice('Foto profil berhasil diganti.');
    } catch (error) { fail(error); }
  },
});

$('shareButton').onclick = () => state.sharing ? stopSharing() : startSharing();
$('centerButton').onclick = () => map.center();
$('cancelPlace').onclick = () => { state.draft = null; map.setDraft(null); draw(); };
$('savePlace').onclick = async () => {
  const name = $('placeName').value.trim();
  if (!state.draft || !name || !state.selected) return notice('Klik peta dan isi nama tempat.', true);
  if (state.demo) state.data.places.push({ id: crypto.randomUUID(), group_id: state.selected.id, name, ...state.draft, radius_m: 150, created_by: 'me' });
  else {
    const { error } = await db.from('places').insert({ group_id: state.selected.id, created_by: state.session.user.id, name, ...state.draft, radius_m: 150 });
    if (error) return fail(error);
    await refresh();
  }
  state.draft = null; $('placeName').value = ''; map.setDraft(null); draw(); notice('Tempat tersimpan.');
};

$('createGroup').onclick = async () => {
  if (!requireLive()) return;
  const name = $('newGroupName').value.trim(), nickname = $('nickname').value.trim();
  if (!name || !nickname) return notice('Isi nama grup dan nama kamu.', true);
  const { data, error } = await db.rpc('create_group', { group_name: name, display_name: nickname });
  if (error) return fail(error);
  $('newGroupName').value = ''; await refreshGroups(data);
};
$('joinGroup').onclick = async () => {
  if (!requireLive()) return;
  const code = $('joinCode').value.trim(), nickname = $('nickname').value.trim();
  if (!code || !nickname) return notice('Isi kode undangan dan nama kamu.', true);
  const { data, error } = await db.rpc('join_group', { code, display_name: nickname });
  if (error) return fail(error);
  $('joinCode').value = ''; await refreshGroups(data);
};

document.querySelectorAll('[data-entry]').forEach(button => {
  button.onclick = () => showPage(button.dataset.entry);
});
$('demoButton').classList.toggle('hidden', !!db);
$('demoButton').onclick = () => showPage('dashboard');
$('homeButton').onclick = () => showPage('welcome');
$('notificationButton').onclick = async () => {
  try {
    await placeNotifier.enable(state.demo);
    $('notificationButton').textContent = 'Notifikasi aktif';
    if (!state.demo) notice('Notifikasi browser aktif selama web dibuka.');
  } catch (error) { fail(error); }
};
document.querySelectorAll('[data-feature]').forEach(button => {
  button.onclick = () => features.setFeature(button.dataset.feature);
});
$('accountButton').onclick = () => features.setFeature('account');

async function submitAuth(kind, event) {
  event.preventDefault();
  if (!db) {
    notice('Hubungkan Supabase untuk membuat akun atau masuk. Kamu juga bisa melihat dashboard demo.');
    openConfig();
    return;
  }
  const signup = kind === 'signup';
  const email = $(signup ? 'signupEmail' : 'loginEmail').value.trim();
  const password = $(signup ? 'signupPassword' : 'loginPassword').value;
  const submit = event.submitter;
  if (submit) submit.disabled = true;
  try {
    const result = signup
      ? await db.auth.signUp({ email, password, options: { data: { nickname: $('signupName').value.trim() } } })
      : await db.auth.signInWithPassword({ email, password });
    if (result.error) throw result.error;
    if (result.data.session) {
      state.session = result.data.session;
      await refreshGroups();
      draw(); showPage('dashboard');
    } else {
      notice('Cek email untuk konfirmasi akun, lalu masuk.');
      showPage('login');
    }
  } catch (error) { fail(error); }
  finally { if (submit) submit.disabled = false; }
}
$('signupForm').onsubmit = event => submitAuth('signup', event);
$('loginForm').onsubmit = event => submitAuth('login', event);
$('logoutButton').onclick = async () => {
  if (state.sharing || state.sharingPending) await stopSharing();
  const { error } = await db.auth.signOut();
  if (error) return fail(error);
  state.session = null; state.groups = []; state.selected = null; state.data = empty(); state.avatars = {};
  draw(); showPage('login');
};

function openConfig() { $('supabaseUrl').value = savedConfig?.url || ''; $('supabaseKey').value = savedConfig?.key || ''; $('configDialog').showModal(); }
$('configButton').onclick = openConfig;
$('entryConfigButton').onclick = openConfig;
$('saveConfig').onclick = () => {
  const url = $('supabaseUrl').value.trim(), key = $('supabaseKey').value.trim();
  try { connect(url, key); localStorage.setItem('kabarin-web-config', JSON.stringify({ url, key })); location.reload(); }
  catch (error) { fail(error); }
};
$('resetConfig').onclick = () => { localStorage.removeItem('kabarin-web-config'); location.reload(); };
window.addEventListener('resize', () => map.invalidateSize());

draw();
map.center();
if (db) {
  db.auth.getSession().then(async ({ data, error }) => {
    if (error) return fail(error);
    state.session = data.session;
    if (state.session) { await refreshGroups(); showPage('dashboard'); }
    draw();
  });
  db.auth.onAuthStateChange((event, session) => {
    if (event === 'SIGNED_OUT') { state.session = null; state.groups = []; state.selected = null; state.data = empty(); state.avatars = {}; draw(); showPage('login'); }
    else if (event === 'TOKEN_REFRESHED') state.session = session;
  });
  setInterval(() => { void refresh(); features.refreshSafety(); }, 15_000);
}
