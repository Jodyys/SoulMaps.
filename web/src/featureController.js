import { loadHistory } from './data';
import { summarizeDriving, weekRange } from './driving';
import { renderFeature } from './featureViews';

const $ = id => document.getElementById(id);
const localDay = value => {
  const date = new Date(value);
  return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}-${String(date.getDate()).padStart(2, '0')}`;
};

export function createFeatureController({ state, db, map, draw, notice, fail, startSharing, stopSharing, changeAvatar }) {
  const seenSafety = new Set();
  let safetyLoaded = false;
  let safetyGroup = null;
  let reportRequest = 0;
  state.feature = 'circles';
  state.driveOffset = 0;
  state.driveReports = [];
  state.driveLoading = false;
  state.safetyEvents = [];
  state.safetyError = false;
  state.historyDate = localDay(new Date());
  state.historyUser = state.demo ? 'rani' : null;
  state.historyPoints = [];

  const actions = {
    setFeature,
    setDriveOffset: offset => { state.driveOffset = offset; void loadDriving(); },
    sendSafety,
    resolveSafety,
    loadHistoryDay,
    showHistoryRoute,
    showSafetyLocation: event => { setFeature('circles'); requestAnimationFrame(() => map.focus(event)); },
    toggleSharing: () => state.sharing ? stopSharing() : startSharing(),
    logout: () => $('logoutButton').click(),
    changeAvatar,
    enableNotifications: async () => {
      if ('Notification' in window) await Notification.requestPermission();
      render();
    },
  };

  function render() {
    $('featureView').classList.toggle('hidden', state.feature === 'circles');
    $('layout').classList.toggle('feature-mode', state.feature !== 'circles');
    document.querySelectorAll('[data-feature]').forEach(button => {
      button.classList.toggle('active', button.dataset.feature === state.feature);
    });
    if (state.feature !== 'circles') renderFeature($('featureView'), state, actions);
  }

  function setFeature(name) {
    state.feature = name;
    render();
    window.scrollTo({ top: 0, behavior: 'auto' });
    if (name === 'circles') requestAnimationFrame(() => { map.invalidateSize(); map.center(); });
    if (name === 'driving') void loadDriving();
    if (name === 'safety') void refreshSafety();
    if (name === 'history') void loadHistoryDay();
  }

  async function loadDriving() {
    const request = ++reportRequest;
    state.driveLoading = true; render();
    if (state.demo) {
      state.driveReports = state.driveOffset ? [
        { name: 'Kamu', trips: 2, distanceKm: 12.4, topSpeedKmh: 53 },
        { name: 'Rani', trips: 1, distanceKm: 7.1, topSpeedKmh: 44 },
      ] : [
        { name: 'Kamu', trips: 3, distanceKm: 18.2, topSpeedKmh: 58 },
        { name: 'Rani', trips: 2, distanceKm: 11.6, topSpeedKmh: 49 },
      ];
      state.driveLoading = false; render(); return;
    }
    if (!db || !state.selected) { state.driveReports = []; state.driveLoading = false; render(); return; }
    const { from, to } = weekRange(state.driveOffset);
    try {
      const reports = await Promise.all(state.data.members.map(async member => {
        const points = await loadHistory(db, state.selected.id, member.user_id, from, to);
        return { name: member.nickname, ...summarizeDriving(points) };
      }));
      if (request === reportRequest) state.driveReports = reports;
    } catch (error) { if (request === reportRequest) fail(error); }
    if (request === reportRequest) { state.driveLoading = false; render(); }
  }

  async function refreshSafety() {
    if (state.demo || !db || !state.selected || !state.session) return;
    const groupId = state.selected.id;
    if (safetyGroup !== groupId) { seenSafety.clear(); safetyLoaded = false; safetyGroup = groupId; }
    const { data, error } = await db.from('safety_events').select('id,group_id,user_id,kind,latitude,longitude,created_at,resolved_at')
      .eq('group_id', groupId).order('created_at', { ascending: false }).limit(30);
    if (state.selected?.id !== groupId) return;
    if (error) { state.safetyError = true; render(); return; }
    state.safetyError = false;
    for (const event of data || []) {
      if (safetyLoaded && !seenSafety.has(event.id) && event.kind === 'sos' && event.user_id !== state.session.user.id) {
        const name = state.data.members.find(member => member.user_id === event.user_id)?.nickname || 'Anggota';
        notice(`SOS dari ${name}. Buka tab Safety untuk melihatnya.`, true);
        if ('Notification' in window && Notification.permission === 'granted') new Notification('SOS Kabarin', { body: `${name} meminta bantuan di grup.` });
      }
      seenSafety.add(event.id);
    }
    safetyLoaded = true;
    state.safetyEvents = data || [];
    if (state.feature === 'safety') render();
  }

  async function sendSafety(kind) {
    if (!state.selected) return notice('Pilih grup dulu.', true);
    if (kind === 'sos' && !window.confirm(state.demo ? 'Tampilkan SOS contoh di layar ini?' : 'Kirim SOS ke anggota grup yang sedang online? Ini bukan panggilan layanan darurat.')) return;
    const point = state.data.locations.find(location => location.user_id === (state.demo ? 'me' : state.session?.user.id));
    let coords = point;
    if (!state.demo && navigator.geolocation) {
      coords = await new Promise(resolve => navigator.geolocation.getCurrentPosition(
        position => resolve({ latitude: position.coords.latitude, longitude: position.coords.longitude }),
        () => resolve(point), { enableHighAccuracy: true, maximumAge: 10000, timeout: 5000 }));
    }
    const record = { group_id: state.selected.id, user_id: state.demo ? 'me' : state.session.user.id,
      kind, latitude: coords?.latitude ?? null, longitude: coords?.longitude ?? null };
    if (state.demo) {
      state.safetyEvents.unshift({ ...record, id: crypto.randomUUID(), created_at: new Date().toISOString(), resolved_at: null });
    } else {
      const { error } = await db.from('safety_events').insert(record);
      if (error) { state.safetyError = true; return fail(new Error('Gagal mengirim. Jalankan supabase/plus.sql di project Supabase terlebih dahulu.')); }
      await refreshSafety();
    }
    render();
    if (state.demo) notice(kind === 'sos' ? 'SOS demo tampil di layar ini; tidak dikirim ke orang lain.' : 'Kabar aman demo tampil di layar ini.');
    else notice(kind === 'sos' ? `SOS tercatat untuk anggota grup yang online.${coords ? '' : ' Lokasi tidak tersedia.'}` : 'Kabar aman terkirim.');
  }

  async function resolveSafety(id) {
    if (state.demo) {
      const event = state.safetyEvents.find(item => item.id === id);
      if (event) event.resolved_at = new Date().toISOString();
    } else {
      const { error } = await db.from('safety_events').update({ resolved_at: new Date().toISOString() }).eq('id', id);
      if (error) return fail(error);
      await refreshSafety();
    }
    render();
  }

  async function loadHistoryDay() {
    const userId = state.historyUser || state.data.members[0]?.user_id;
    state.historyUser = userId;
    if (!userId || !state.selected) { state.historyPoints = []; render(); return; }
    if (state.demo) { state.historyPoints = state.data.routes?.[userId] || []; render(); return; }
    const start = new Date(`${state.historyDate}T00:00:00`);
    if (Number.isNaN(start.getTime())) return;
    const end = new Date(start); end.setDate(end.getDate() + 1);
    try { state.historyPoints = await loadHistory(db, state.selected.id, userId, start.toISOString(), end.toISOString()); }
    catch (error) { fail(error); state.historyPoints = []; }
    render();
  }

  function showHistoryRoute() {
    state.route = state.historyPoints;
    state.routeUser = state.historyUser;
    setFeature('circles');
    draw();
  }

  return { actions, render, setFeature, refreshSafety };
}
