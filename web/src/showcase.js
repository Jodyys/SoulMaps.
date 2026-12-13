import * as L from 'leaflet';
import brandMark from '../../assets/soulmaps-mark.png';
import circleIcon from '../../assets/icon-tiles/primary-0-0.png';
import routeIcon from '../../assets/icon-tiles/primary-0-1.png';
import placeIcon from '../../assets/icon-tiles/primary-0-2.png';
import activityIcon from '../../assets/icon-tiles/actions-3-1.png';
import batteryIcon from '../../assets/icon-tiles/primary-2-1.png';
import arrivedIcon from '../../assets/icon-tiles/actions-0-0.png';
import safeIcon from '../../assets/icon-tiles/primary-3-2.png';
import './showcase.css';

document.querySelectorAll('[data-brand-mark]').forEach(image => { image.src = brandMark; });
Object.entries({ circle: circleIcon, route: routeIcon, place: placeIcon, activity: activityIcon, battery: batteryIcon, arrived: arrivedIcon, safe: safeIcon }).forEach(([name, url]) => {
  document.documentElement.style.setProperty(`--icon-${name}`, `url("${url}")`);
});
const favicon = document.createElement('link');
favicon.rel = 'icon';
favicon.href = brandMark;
document.head.append(favicon);

const people = [
  { id: 'alya', name: 'Alya', initial: 'A', battery: 84, status: 'Di Rumah · 12 menit', point: [-6.2044, 106.8216] },
  { id: 'nara', name: 'Nara', initial: 'N', battery: 63, status: 'Dekat Taman Menteng · baru saja', point: [-6.1961, 106.8292] },
];
const places = [
  { name: 'Rumah', detail: 'Area notifikasi · 150 m', point: [-6.2044, 106.8216] },
  { name: 'Taman Menteng', detail: 'Area notifikasi · 150 m', point: [-6.1961, 106.8292] },
];
const route = [[-6.2044, 106.8216], [-6.2021, 106.8250], [-6.1996, 106.8262], [-6.1961, 106.8292]];
const map = L.map('showcaseMap', { zoomControl: false, scrollWheelZoom: false }).setView([-6.2001, 106.825], 14);
L.tileLayer('https://tile.openstreetmap.org/{z}/{x}/{y}.png', { maxZoom: 18, attribution: '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap contributors</a>' }).addTo(map);
const markerLayer = L.layerGroup().addTo(map);
const placesLayer = L.layerGroup().addTo(map);
const routeLayer = L.layerGroup().addTo(map);
const bounds = L.latLngBounds(people.map(person => person.point));

function makeMarker(person) {
  const initial = person.initial;
  const icon = L.divIcon({ className: '', html: `<span class="map-marker-wrap"><span class="map-marker ${person.id === 'nara' ? 'b' : ''}">${initial}</span><span class="map-marker-battery"><span class="icon-mask icon-battery"></span>${person.battery}%</span></span>`, iconSize: [56, 61], iconAnchor: [22, 54] });
  return L.marker(person.point, { icon }).bindPopup(`<strong>${person.name}</strong><br>${person.status}<br>Baterai ${person.battery}%`).addTo(markerLayer);
}
const memberMarkers = Object.fromEntries(people.map(person => [person.id, makeMarker(person)]));

function showAll() { map.fitBounds(bounds.pad(0.35), { maxZoom: 14, animate: true }); }
document.getElementById('mapReset').addEventListener('click', showAll);

const views = {
  circle: { title: 'Lingkaran', mapTitle: 'Semua orang, satu peta.', panelTitle: 'Anggota', count: '2 orang' },
  routes: { title: 'Rute', mapTitle: 'Perjalanan yang dibagikan.', panelTitle: 'Perjalanan', count: '1 rute' },
  places: { title: 'Tempat', mapTitle: 'Tempat yang berarti.', panelTitle: 'Tempat tersimpan', count: '2 tempat' },
  activity: { title: 'Aktivitas', mapTitle: 'Kabar terbaru dari peta.', panelTitle: 'Terbaru', count: '3 kabar' },
};

function renderPanel(view) {
  const panel = document.getElementById('dynamicPanel');
  if (view === 'circle') {
    panel.innerHTML = people.map(person => `<button class="member-card" type="button" data-person="${person.id}"><span class="member-photo ${person.id === 'nara' ? 'b' : 'a'}">${person.initial}</span><span class="member-copy"><strong>${person.name}</strong><small>${person.status}</small></span><span class="battery"><span class="icon-mask icon-battery"></span>${person.battery}%</span><span class="member-chevron">›</span></button>`).join('') + '<p class="detail-hint">Pilih anggota untuk melihat posisinya di peta.</p>';
    panel.querySelectorAll('[data-person]').forEach(button => button.addEventListener('click', () => {
      panel.querySelectorAll('.member-card').forEach(card => card.classList.toggle('selected', card === button));
      const person = people.find(item => item.id === button.dataset.person);
      map.flyTo(person.point, 16, { duration: 0.6 });
      memberMarkers[person.id].openPopup();
    }));
  } else if (view === 'routes') {
    panel.innerHTML = '<div class="list-card"><span class="list-icon icon-mask icon-route"></span><span><strong>Alya ke Taman Menteng</strong><small>Perjalanan contoh · 1,8 km</small></span><span class="list-meta">Hari ini</span></div><p class="detail-hint">Garis di peta memperlihatkan contoh rute yang dibagikan anggota.</p>';
  } else if (view === 'places') {
    panel.innerHTML = places.map(place => `<div class="list-card"><span class="list-icon icon-mask icon-place"></span><span><strong>${place.name}</strong><small>${place.detail}</small></span></div>`).join('') + '<p class="detail-hint">Notifikasi tempat membantu lingkaran tahu saat anggota tiba atau pergi.</p>';
  } else {
    panel.innerHTML = '<div class="list-card"><span class="list-icon icon-mask icon-arrived"></span><span><strong>Alya tiba di Rumah</strong><small>Lokasi penting</small></span><span class="activity-time">16.42</span></div><div class="list-card"><span class="list-icon icon-mask icon-route"></span><span><strong>Nara mulai bergerak</strong><small>Perjalanan dibagikan</small></span><span class="activity-time">16.31</span></div><div class="list-card"><span class="list-icon icon-mask icon-safe"></span><span><strong>Lingkaran terhubung</strong><small>Kedua anggota aktif</small></span><span class="activity-time">16.20</span></div>';
  }
}

function selectView(view) {
  if (!views[view]) return;
  document.querySelectorAll('.nav-item').forEach(button => {
    const active = button.dataset.view === view;
    button.classList.toggle('active', active);
    if (active) button.setAttribute('aria-current', 'page'); else button.removeAttribute('aria-current');
  });
  document.getElementById('viewTitle').textContent = views[view].title;
  document.getElementById('mapTitle').textContent = views[view].mapTitle;
  document.getElementById('panelTitle').textContent = views[view].panelTitle;
  document.getElementById('panelCount').textContent = views[view].count;
  routeLayer.clearLayers();
  placesLayer.clearLayers();
  if (view === 'routes') {
    L.polyline(route, { color: '#15877e', weight: 4, opacity: 0.9 }).addTo(routeLayer);
    map.fitBounds(L.latLngBounds(route).pad(0.3), { maxZoom: 15 });
  } else if (view === 'places') {
    places.forEach(place => L.circle(place.point, { radius: 150, color: '#159385', weight: 1.5, fillColor: '#159385', fillOpacity: 0.1 }).bindPopup(place.name).addTo(placesLayer));
    showAll();
  } else showAll();
  renderPanel(view);
}

document.querySelectorAll('.nav-item').forEach(button => button.addEventListener('click', () => selectView(button.dataset.view)));
selectView('circle');
window.addEventListener('resize', () => map.invalidateSize());
