import * as L from 'leaflet';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import Lenis from 'lenis';
import { animate, spring } from 'motion';
import brandMark from '../../assets/soulmaps-icon.png';
import './showcase.css';

gsap.registerPlugin(ScrollTrigger);

// 1. Lenis buttery-smooth inertia scroll synced with GSAP ScrollTrigger
const lenis = new Lenis({
  duration: 1.15,
  easing: (t) => Math.min(1, 1.001 - Math.pow(2, -10 * t)),
  smoothWheel: true,
});
lenis.on('scroll', ScrollTrigger.update);
gsap.ticker.add((time) => {
  lenis.raf(time * 1000);
});
gsap.ticker.lagSmoothing(0);

// Smooth anchor navigation via Lenis
document.querySelectorAll('a[href^="#"]').forEach((anchor) => {
  anchor.addEventListener('click', (e) => {
    const target = anchor.getAttribute('href');
    if (!target || target === '#') return;
    const el = document.querySelector(target);
    if (el) {
      e.preventDefault();
      lenis.scrollTo(el, { offset: -84 });
    }
  });
});

// 2. GSAP + ScrollTrigger Choreography
const heroTl = gsap.timeline({ defaults: { ease: 'power3.out' } });
heroTl
  .from('.js-hero-reveal', { y: 34, opacity: 0, duration: 0.9, stagger: 0.11 })
  .from('.js-hero-stage', { y: 44, opacity: 0, scale: 0.96, duration: 1.05 }, '-=0.55')
  .from('.js-float-chip', { y: 18, opacity: 0, scale: 0.92, duration: 0.7, stagger: 0.14 }, '-=0.45');

// Parallax 3D hero artwork on scroll
gsap.to('.js-parallax-img', {
  yPercent: 10,
  ease: 'none',
  scrollTrigger: {
    trigger: '.js-hero-stage',
    start: 'top bottom',
    end: 'bottom top',
    scrub: true,
  },
});

// Dashboard scale-in elevation on scroll
gsap.from('.js-dashboard-card', {
  y: 48,
  scale: 0.95,
  opacity: 0,
  duration: 0.95,
  ease: 'power3.out',
  scrollTrigger: {
    trigger: '.js-dashboard-card',
    start: 'top 84%',
    once: true,
  },
});

// Staggered Bento feature cards
gsap.from('.js-bento-card', {
  y: 36,
  opacity: 0,
  duration: 0.8,
  stagger: 0.1,
  ease: 'power3.out',
  scrollTrigger: {
    trigger: '.bento-grid',
    start: 'top 82%',
    once: true,
  },
});

// Section headings reveal
gsap.utils.toArray('.js-scroll-reveal').forEach((el) => {
  gsap.from(el, {
    y: 28,
    opacity: 0,
    duration: 0.8,
    ease: 'power3.out',
    scrollTrigger: { trigger: el, start: 'top 86%', once: true },
  });
});

// 3. Motion spring physics for magnetic buttons & interactive spotlight
document.querySelectorAll('[data-magnetic]').forEach((btn) => {
  btn.addEventListener('pointermove', (e) => {
    const rect = btn.getBoundingClientRect();
    const x = (e.clientX - rect.left - rect.width / 2) * 0.16;
    const y = (e.clientY - rect.top - rect.height / 2) * 0.16;
    animate(btn, { x, y }, { type: spring, stiffness: 320, damping: 20 });
  });
  btn.addEventListener('pointerleave', () => {
    animate(btn, { x: 0, y: 0 }, { type: spring, stiffness: 260, damping: 18 });
  });
});

document.querySelectorAll('.bento-card').forEach((card) => {
  card.addEventListener('pointermove', (e) => {
    const rect = card.getBoundingClientRect();
    card.style.setProperty('--mx', `${e.clientX - rect.left}px`);
    card.style.setProperty('--my', `${e.clientY - rect.top}px`);
  });
});

// 4. Brand Icons & Interactive Dark Leaflet Dashboard
const svgIcon = (path) =>
  `data:image/svg+xml,${encodeURIComponent(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="#ffffff" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">${path}</svg>`)}`;

const icons = {
  circle: svgIcon('<circle cx="9" cy="7" r="3"/><circle cx="17" cy="9" r="2.5"/><path d="M3 19a6 6 0 0 1 12 0"/><path d="M15 19a4.5 4.5 0 0 1 6 0"/>'),
  route: svgIcon('<circle cx="6" cy="18" r="2.5"/><circle cx="18" cy="6" r="2.5"/><path d="M8.5 18H13a3 3 0 0 0 0-6h-2a3 3 0 0 1 0-6h4.5"/>'),
  place: svgIcon('<path d="M12 21s-6-5.3-6-10a6 6 0 1 1 12 0c0 4.7-6 10-6 10z"/><circle cx="12" cy="11" r="2.5"/>'),
  activity: svgIcon('<path d="M3 12h4l3-7 4 14 3-7h4"/>'),
  battery: svgIcon('<rect x="2" y="7" width="17" height="10" rx="2"/><path d="M22 11v2"/><path d="M6 11h7v2H6z" fill="#ffffff"/>'),
  arrived: svgIcon('<circle cx="12" cy="12" r="9"/><path d="m8.5 12.5 2.5 2.5 4.5-5"/>'),
  safe: svgIcon('<path d="M12 3 5 6v6c0 4.5 3 7.8 7 9 4-1.2 7-4.5 7-9V6l-7-3z"/><path d="m9 12 2 2 4-4"/>'),
};

document.querySelectorAll('[data-brand-mark]').forEach((image) => { image.src = brandMark; });
Object.entries(icons).forEach(([name, url]) => {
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
L.tileLayer('https://{s}.basemaps.cartocdn.com/dark_all/{z}/{x}/{y}{r}.png', {
  maxZoom: 19,
  attribution: '&copy; OpenStreetMap &copy; CARTO',
}).addTo(map);

const markerLayer = L.layerGroup().addTo(map);
const placesLayer = L.layerGroup().addTo(map);
const routeLayer = L.layerGroup().addTo(map);
const bounds = L.latLngBounds(people.map((person) => person.point));

function makeMarker(person) {
  const icon = L.divIcon({
    className: '',
    html: `<span class="map-marker-wrap"><span class="map-marker ${person.id === 'nara' ? 'b' : ''}">${person.initial}</span><span class="map-marker-battery"><span class="icon-mask icon-battery"></span>${person.battery}%</span></span>`,
    iconSize: [56, 61],
    iconAnchor: [22, 54],
  });
  return L.marker(person.point, { icon }).bindPopup(`<strong>${person.name}</strong><br>${person.status}<br>Baterai ${person.battery}%`).addTo(markerLayer);
}
const memberMarkers = Object.fromEntries(people.map((person) => [person.id, makeMarker(person)]));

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
    panel.innerHTML = people.map((person) => `<button class="member-card" type="button" data-person="${person.id}"><span class="member-photo ${person.id === 'nara' ? 'b' : 'a'}">${person.initial}</span><span class="member-copy"><strong>${person.name}</strong><small>${person.status}</small></span><span class="battery"><span class="icon-mask icon-battery"></span>${person.battery}%</span></button>`).join('') + '<p class="detail-hint">Pilih anggota untuk melihat posisinya di peta.</p>';
    panel.querySelectorAll('[data-person]').forEach((button) => button.addEventListener('click', () => {
      panel.querySelectorAll('.member-card').forEach((card) => card.classList.toggle('selected', card === button));
      const person = people.find((item) => item.id === button.dataset.person);
      map.flyTo(person.point, 16, { duration: 0.7 });
      memberMarkers[person.id].openPopup();
    }));
  } else if (view === 'routes') {
    panel.innerHTML = '<div class="list-card"><span class="icon-mask icon-route"></span><span class="member-copy"><strong>Alya ke Taman Menteng</strong><small>Perjalanan contoh · 1,8 km</small></span><span class="list-meta">Hari ini</span></div><p class="detail-hint">Garis di peta memperlihatkan rute yang dibagikan.</p>';
  } else if (view === 'places') {
    panel.innerHTML = places.map((place) => `<div class="list-card"><span class="icon-mask icon-place"></span><span class="member-copy"><strong>${place.name}</strong><small>${place.detail}</small></span></div>`).join('') + '<p class="detail-hint">Notifikasi otomatis saat anggota tiba atau pergi.</p>';
  } else {
    panel.innerHTML = '<div class="list-card"><span class="icon-mask icon-arrived"></span><span class="member-copy"><strong>Alya tiba di Rumah</strong><small>Lokasi penting</small></span><span class="activity-time">16.42</span></div><div class="list-card"><span class="icon-mask icon-route"></span><span class="member-copy"><strong>Nara mulai bergerak</strong><small>Perjalanan dibagikan</small></span><span class="activity-time">16.31</span></div><div class="list-card"><span class="icon-mask icon-safe"></span><span class="member-copy"><strong>Lingkaran terhubung</strong><small>Kedua anggota aktif</small></span><span class="activity-time">16.20</span></div>';
  }
  animate(panel, { opacity: [0, 1], y: [8, 0] }, { type: spring, stiffness: 300, damping: 24 });
}

function selectView(view) {
  if (!views[view]) return;
  document.querySelectorAll('.nav-item').forEach((button) => {
    const active = button.dataset.view === view;
    button.classList.toggle('active', active);
    if (active) button.setAttribute('aria-current', 'page'); else button.removeAttribute('aria-current');
  });
  document.getElementById('viewTitle').textContent = views[view].title;
  document.getElementById('crumbTitle').textContent = views[view].title;
  document.getElementById('mapTitle').textContent = views[view].mapTitle;
  document.getElementById('panelTitle').textContent = views[view].panelTitle;
  document.getElementById('panelCount').textContent = views[view].count;
  routeLayer.clearLayers();
  placesLayer.clearLayers();
  if (view === 'routes') {
    L.polyline(route, { color: '#2dd4bf', weight: 4, opacity: 0.95 }).addTo(routeLayer);
    map.fitBounds(L.latLngBounds(route).pad(0.3), { maxZoom: 15 });
  } else if (view === 'places') {
    places.forEach((place) => L.circle(place.point, { radius: 150, color: '#2dd4bf', weight: 1.5, fillColor: '#2dd4bf', fillOpacity: 0.14 }).bindPopup(place.name).addTo(placesLayer));
    showAll();
  } else showAll();
  renderPanel(view);
}

document.querySelectorAll('.nav-item').forEach((button) => button.addEventListener('click', () => selectView(button.dataset.view)));
selectView('circle');
window.addEventListener('resize', () => map.invalidateSize());
