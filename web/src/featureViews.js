const make = (tag, className, value) => {
  const element = document.createElement(tag);
  if (className) element.className = className;
  if (value !== undefined) element.textContent = value;
  return element;
};
const date = value => new Date(value).toLocaleString('id-ID', { dateStyle: 'medium', timeStyle: 'short' });
const localDay = value => `${value.getFullYear()}-${String(value.getMonth() + 1).padStart(2, '0')}-${String(value.getDate()).padStart(2, '0')}`;

function heading(kicker, title, text) {
  const block = make('div', 'feature-heading');
  block.append(make('span', 'eyebrow', kicker), make('h1', '', title), make('p', '', text));
  return block;
}

function card(title, text, icon) {
  const item = make('div', 'feature-card');
  item.append(make('span', 'feature-icon', icon));
  const copy = make('div');
  copy.append(make('strong', '', title), make('p', '', text));
  item.append(copy);
  return item;
}

function action(label, onClick, secondary = false) {
  const button = make('button', secondary ? 'feature-action secondary' : 'feature-action', label);
  button.type = 'button';
  button.onclick = onClick;
  return button;
}

function renderDriving(root, state, actions) {
  root.append(heading('PERJALANAN', 'Ringkasan berkendara', 'Perkiraan dari titik lokasi yang dibagikan selama web terbuka.'));
  const filters = make('div', 'feature-filters');
  for (const [offset, label] of [[0, 'Minggu ini'], [1, 'Minggu lalu']]) {
    const button = make('button', state.driveOffset === offset ? 'active' : '', label);
    button.type = 'button'; button.onclick = () => actions.setDriveOffset(offset); filters.append(button);
  }
  root.append(filters);
  if (state.driveLoading) { root.append(make('p', 'feature-muted', 'Menghitung perjalanan…')); return; }
  const reports = state.driveReports || [];
  const total = reports.reduce((sum, report) => sum + report.trips, 0);
  const kilometers = reports.reduce((sum, report) => sum + report.distanceKm, 0);
  const speed = Math.max(0, ...reports.map(report => report.topSpeedKmh));
  const stats = make('div', 'feature-stats');
  for (const [value, label] of [[total, 'Perjalanan'], [`${kilometers.toFixed(1)} km`, 'Jarak terdeteksi'], [`${speed} km/j`, 'Kecepatan tertinggi']]) {
    const item = make('div', 'feature-stat'); item.append(make('strong', '', String(value)), make('span', '', label)); stats.append(item);
  }
  root.append(stats);
  const list = make('div', 'feature-list');
  for (const report of reports) {
    const row = card(report.name, `${report.trips} perjalanan · ${report.distanceKm.toFixed(1)} km · tertinggi ${report.topSpeedKmh} km/j`, report.name.slice(0, 1).toUpperCase());
    list.append(row);
  }
  root.append(list);
  if (!reports.length) root.append(make('p', 'feature-muted', 'Belum ada data perjalanan untuk periode ini.'));
  root.append(make('p', 'feature-footnote', 'Angka ini perkiraan, bukan alat keselamatan berkendara. Kabarin web belum mendeteksi tabrakan, pengereman mendadak, atau penggunaan ponsel.'));
}

function renderSafety(root, state, actions) {
  root.append(heading('KESELAMATAN', 'Kabar aman', state.demo ? 'Coba alur keselamatan dengan data contoh. Tidak ada pesan sungguhan yang dikirim.' : 'Kirim kabar ke anggota grup yang sedang membuka Kabarin.'));
  const controls = make('div', 'feature-safety-actions');
  controls.append(action('Kirim SOS', () => actions.sendSafety('sos')));
  controls.append(action('Aku aman', () => actions.sendSafety('checkin'), true));
  controls.append(action('Pengaturan lokasi', () => actions.setFeature('sharing'), true));
  if ('Notification' in window && Notification.permission === 'default') controls.append(action('Notifikasi browser', actions.enableNotifications, true));
  root.append(controls);
  root.append(make('p', 'feature-footnote', 'SOS ini mencatat lokasi dan tampil di aplikasi anggota grup saat mereka online. Belum menghubungi layanan darurat atau mengirim SMS. Untuk keadaan darurat, hubungi nomor darurat setempat.'));
  const section = make('section', 'feature-section');
  section.append(make('h2', '', 'Aktivitas keselamatan'));
  if (state.safetyError) section.append(make('p', 'feature-muted', 'Fitur ini perlu migrasi supabase/plus.sql pada project Supabase.'));
  const list = make('div', 'feature-list');
  for (const event of state.safetyEvents || []) {
    const member = state.data.members.find(person => person.user_id === event.user_id)?.nickname || 'Anggota';
    const row = card(member, `${event.kind === 'sos' ? event.resolved_at ? 'SOS selesai' : 'Meminta bantuan' : 'Mengabarkan aman'} · ${date(event.created_at)}`, event.kind === 'sos' ? '!' : '✓');
    if (event.latitude != null && event.longitude != null) row.append(action('Lihat lokasi', () => actions.showSafetyLocation(event), true));
    if (event.kind === 'sos' && !event.resolved_at && event.user_id === (state.demo ? 'me' : state.session?.user.id)) row.append(action('Selesaikan', () => actions.resolveSafety(event.id), true));
    list.append(row);
  }
  section.append(list);
  if (!list.children.length) section.append(make('p', 'feature-muted', 'Belum ada kabar keselamatan.'));
  root.append(section);
}

function renderFeatures(root, state, actions) {
  root.append(heading('FITUR KABARIN', 'Semua yang kamu butuhkan', 'Fitur mandiri yang tersedia untuk grupmu, tanpa paket berbayar.'));
  const list = make('div', 'feature-grid');
  const items = [
    ['Riwayat lokasi 30 hari', 'Lihat kembali rute anggota yang memilih berbagi lokasi.', '◷', 'history'],
    ['Tempat tanpa batas', 'Simpan rumah, kantor, atau tempat penting lainnya.', '⌂', 'circles'],
    ['Laporan perjalanan', 'Ringkasan mingguan dari titik lokasi yang tersedia.', '▣', 'driving'],
    ['SOS dalam aplikasi', 'Kirim sinyal ke anggota grup yang sedang online.', '◇', 'safety'],
  ];
  for (const [title, text, icon, feature] of items) {
    const item = card(title, text, icon);
    item.classList.add('clickable'); item.tabIndex = 0; item.onclick = () => actions.setFeature(feature);
    item.onkeydown = event => { if (event.key === 'Enter') item.click(); };
    list.append(item);
  }
  root.append(list);
}

function renderHistory(root, state, actions) {
  root.append(heading('RIWAYAT LOKASI', 'Lihat perjalanan', 'Pilih anggota dan tanggal dalam 30 hari terakhir.'));
  const filters = make('div', 'history-filters');
  const select = make('select');
  for (const member of state.data.members) { const option = make('option', '', member.nickname); option.value = member.user_id; select.append(option); }
  select.value = state.historyUser || state.data.members[0]?.user_id || '';
  select.onchange = () => { state.historyUser = select.value; actions.loadHistoryDay(); };
  const input = make('input'); input.type = 'date'; input.value = state.historyDate;
  input.max = localDay(new Date());
  const min = new Date(); min.setDate(min.getDate() - 29); input.min = localDay(min);
  input.onchange = () => { state.historyDate = input.value; actions.loadHistoryDay(); };
  filters.append(select, input); root.append(filters);
  const count = state.historyPoints?.length || 0;
  root.append(card('Titik lokasi', `${count} titik pada tanggal terpilih`, '⌖'));
  if (count > 1) root.append(action('Tampilkan rute di peta', () => actions.showHistoryRoute()));
  if (!count) root.append(make('p', 'feature-muted', 'Belum ada riwayat pada tanggal ini.'));
  root.append(make('p', 'feature-footnote', 'Riwayat hanya tercatat saat anggota berbagi lokasi. Data lama sebelum migrasi 30 hari tidak dapat dipulihkan.'));
}

function renderAccount(root, state, actions) {
  root.append(heading('AKUN', 'Pengaturan akun', 'Atur akun dan pilihan berbagi lokasimu.'));
  const email = state.session?.user.email || 'Mode demo';
  const nickname = state.demo ? 'Kamu' : state.session?.user.user_metadata?.nickname || email.split('@')[0];
  const profile = make('div', 'feature-card account-profile');
  const avatar = make('span', 'account-avatar');
  const photo = state.avatars[state.demo ? 'me' : state.session?.user.id];
  if (photo) { const image = make('img'); image.src = photo; image.alt = 'Foto profil'; avatar.append(image); }
  else avatar.textContent = nickname.slice(0, 1).toUpperCase();
  const copy = make('div'); copy.append(make('strong', '', nickname), make('p', '', email));
  const input = make('input', 'visually-hidden'); input.type = 'file'; input.accept = 'image/jpeg,image/png,image/webp';
  input.setAttribute('aria-label', 'Pilih foto profil');
  input.onchange = () => { if (input.files?.[0]) actions.changeAvatar(input.files[0]); };
  profile.append(avatar, copy, action('Ganti foto', () => input.click(), true), input);
  root.append(profile);
  root.append(make('p', 'feature-muted', 'JPG, PNG, atau WebP maksimal 2 MB. Foto terlihat oleh anggota grupmu.'));
  root.append(card('Status email', state.demo ? 'Data contoh' : state.session?.user.email_confirmed_at ? 'Terverifikasi' : 'Belum diverifikasi', '✉'));
  const controls = make('div', 'feature-safety-actions');
  controls.append(action('Berbagi lokasi', () => actions.setFeature('sharing')));
  if (state.session) controls.append(action('Keluar akun', actions.logout, true));
  root.append(controls);
}

function renderSharing(root, state, actions) {
  root.append(heading('BERBAGI LOKASI', 'Siapa yang bisa melihatmu?', 'Lokasimu hanya terlihat oleh anggota grup saat kamu memilih untuk berbagi.'));
  const status = card('Lokasiku', state.sharingPending ? 'Menunggu izin dan sinyal lokasi...' : state.sharing ? 'Aktif selama tab ini terbuka' : 'Tidak dibagikan saat ini', '⌖');
  const button = action(state.sharingPending ? 'Menunggu...' : state.sharing ? 'Berhenti berbagi' : 'Mulai berbagi', actions.toggleSharing);
  button.disabled = state.sharingPending;
  status.append(button); root.append(status);
  const section = make('section', 'feature-section'); section.append(make('h2', '', 'Anggota grup'));
  for (const member of state.data.members) {
    const point = state.data.locations.find(location => location.user_id === member.user_id);
    section.append(card(member.nickname, point ? `Terakhir diperbarui ${date(point.updated_at)}` : 'Tidak berbagi lokasi', member.nickname.slice(0, 1).toUpperCase()));
  }
  root.append(section);
}

export function renderFeature(root, state, actions) {
  root.replaceChildren();
  if (state.feature === 'driving') renderDriving(root, state, actions);
  if (state.feature === 'safety') renderSafety(root, state, actions);
  if (state.feature === 'features') renderFeatures(root, state, actions);
  if (state.feature === 'history') renderHistory(root, state, actions);
  if (state.feature === 'account') renderAccount(root, state, actions);
  if (state.feature === 'sharing') renderSharing(root, state, actions);
}
