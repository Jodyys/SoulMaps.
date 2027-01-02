import * as L from 'leaflet';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import Lenis from 'lenis';
import { animate, spring } from 'motion';
import brandMark from '../../assets/soulmaps-icon.png';
import mascotTogether from '../../assets/soulmaps-mascot-together.png';
import gameWheel from '../../assets/games/wheel.png';
import gameArena from '../../assets/games/arena.png';
import gameBingo from '../../assets/games/bingo.png';
import './showcase.css';

gsap.registerPlugin(ScrollTrigger);

// 1. Lenis smooth inertia scroll synced with GSAP ScrollTrigger
const lenis = new Lenis({
  duration: 1.1,
  easing: (t) => Math.min(1, 1.001 - Math.pow(2, -10 * t)),
  smoothWheel: true,
});
lenis.on('scroll', ScrollTrigger.update);
gsap.ticker.add((time) => lenis.raf(time * 1000));
gsap.ticker.lagSmoothing(0);

document.querySelectorAll('a[href^="#"]').forEach((anchor) => {
  anchor.addEventListener('click', (e) => {
    const target = anchor.getAttribute('href');
    if (!target || target === '#') return;
    const el = document.querySelector(target);
    if (el) {
      e.preventDefault();
      lenis.scrollTo(el, { offset: -72 });
    }
  });
});

// 2. Real SoulMaps assets
document.querySelectorAll('[data-brand-mark]').forEach((img) => { img.src = brandMark; });
document.querySelectorAll('[data-mascot-together]').forEach((img) => { img.src = mascotTogether; });
document.querySelectorAll('[data-game-wheel]').forEach((img) => { img.src = gameWheel; });
document.querySelectorAll('[data-game-arena]').forEach((img) => { img.src = gameArena; });
document.querySelectorAll('[data-game-bingo]').forEach((img) => { img.src = gameBingo; });

const favicon = document.createElement('link');
favicon.rel = 'icon';
favicon.href = brandMark;
document.head.append(favicon);

// 3. GSAP + ScrollTrigger tasteful editorial motion
gsap.from('.js-hero', { y: 26, opacity: 0, duration: 0.85, stagger: 0.09, ease: 'power3.out' });
gsap.from('.js-phone-wrap', { y: 36, opacity: 0, duration: 1, delay: 0.15, ease: 'power3.out' });

gsap.to('.js-phone-tilt', {
  y: -18,
  rotate: -1.5,
  ease: 'none',
  scrollTrigger: { trigger: '.hero', start: 'top top', end: 'bottom top', scrub: true },
});

gsap.from('.js-map-stage', {
  y: 36,
  opacity: 0,
  duration: 0.85,
  ease: 'power3.out',
  scrollTrigger: { trigger: '.js-map-stage', start: 'top 84%', once: true },
});

gsap.utils.toArray('.js-reveal').forEach((el) => {
  gsap.from(el, {
    y: 28,
    opacity: 0,
    duration: 0.8,
    ease: 'power3.out',
    scrollTrigger: { trigger: el, start: 'top 85%', once: true },
  });
});

// 4. Motion spring interactions (magnetic CTAs + interactive phone chips)
document.querySelectorAll('[data-magnetic]').forEach((btn) => {
  btn.addEventListener('pointermove', (e) => {
    const r = btn.getBoundingClientRect();
    animate(btn, { x: (e.clientX - r.left - r.width / 2) * 0.14, y: (e.clientY - r.top - r.height / 2) * 0.14 }, { type: spring, stiffness: 320, damping: 20 });
  });
  btn.addEventListener('pointerleave', () => {
    animate(btn, { x: 0, y: 0 }, { type: spring, stiffness: 260, damping: 18 });
  });
});

let toastTimer;
document.querySelectorAll('[data-phone-ping]').forEach((btn) => {
  btn.addEventListener('click', () => {
    const toast = document.getElementById('phoneToast');
    toast.textContent = `Terkirim: "${btn.dataset.phonePing}"`;
    animate(toast, { opacity: [0, 1], y: [6, 0] }, { type: spring, stiffness: 340, damping: 22 });
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => { toast.textContent = ''; }, 2000);
  });
});

// 5. Crisp Light Interactive Leaflet Map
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
L.tileLayer('https://{s}.basemaps.cartocdn.com/rastertiles/voyager/{z}/{x}/{y}{r}.png', {
  maxZoom: 19,
  attribution: '&copy; OpenStreetMap &copy; CARTO',
}).addTo(map);

const markerLayer = L.layerGroup().addTo(map);
const placesLayer = L.layerGroup().addTo(map);
const routeLayer = L.layerGroup().addTo(map);
const bounds = L.latLngBounds(people.map((p) => p.point));

function makeMarker(person) {
  const icon = L.divIcon({
    className: '',
    html: `<span class="map-marker-wrap"><span class="map-marker ${person.id === 'nara' ? 'b' : ''}">${person.initial}</span><span class="map-marker-battery">${person.battery}%</span></span>`,
    iconSize: [52, 58],
    iconAnchor: [20, 50],
  });
  return L.marker(person.point, { icon }).bindPopup(`<strong>${person.name}</strong><br>${person.status}`).addTo(markerLayer);
}
const memberMarkers = Object.fromEntries(people.map((p) => [p.id, makeMarker(p)]));

function showAll() { map.fitBounds(bounds.pad(0.35), { maxZoom: 14, animate: true }); }
document.getElementById('mapReset').addEventListener('click', showAll);

const views = {
  circle: { panelTitle: 'Anggota', count: '2 orang' },
  routes: { panelTitle: 'Perjalanan', count: '1 rute' },
  places: { panelTitle: 'Tempat tersimpan', count: '2 tempat' },
  activity: { panelTitle: 'Kabar terbaru', count: '3 kabar' },
};

function renderPanel(view) {
  const panel = document.getElementById('dynamicPanel');
  if (view === 'circle') {
    panel.innerHTML = people.map((p) => `<button class="member-card" type="button" data-person="${p.id}"><span class="member-photo ${p.id === 'nara' ? 'b' : 'a'}">${p.initial}</span><span class="member-copy"><strong>${p.name}</strong><small>${p.status}</small></span><span class="battery">${p.battery}%</span></button>`).join('');
    panel.querySelectorAll('[data-person]').forEach((btn) => btn.addEventListener('click', () => {
      panel.querySelectorAll('.member-card').forEach((c) => c.classList.toggle('selected', c === btn));
      const p = people.find((item) => item.id === btn.dataset.person);
      map.flyTo(p.point, 16, { duration: 0.65 });
      memberMarkers[p.id].openPopup();
    }));
  } else if (view === 'routes') {
    panel.innerHTML = '<div class="list-card"><span class="member-copy"><strong>Alya ke Taman Menteng</strong><small>Perjalanan contoh · 1,8 km</small></span><span class="activity-time">Hari ini</span></div>';
  } else if (view === 'places') {
    panel.innerHTML = places.map((pl) => `<div class="list-card"><span class="member-copy"><strong>${pl.name}</strong><small>${pl.detail}</small></span></div>`).join('');
  } else {
    panel.innerHTML = '<div class="list-card"><span class="member-copy"><strong>Alya tiba di Rumah</strong><small>Lokasi penting</small></span><span class="activity-time">16.42</span></div><div class="list-card"><span class="member-copy"><strong>Nara mulai bergerak</strong><small>Perjalanan dibagikan</small></span><span class="activity-time">16.31</span></div>';
  }
  animate(panel, { opacity: [0, 1], y: [6, 0] }, { type: spring, stiffness: 320, damping: 24 });
}

function selectView(view) {
  if (!views[view]) return;
  document.querySelectorAll('.seg-btn').forEach((btn) => {
    const active = btn.dataset.view === view;
    btn.classList.toggle('active', active);
    btn.setAttribute('aria-selected', String(active));
  });
  document.getElementById('panelTitle').textContent = views[view].panelTitle;
  document.getElementById('panelCount').textContent = views[view].count;
  routeLayer.clearLayers();
  placesLayer.clearLayers();
  if (view === 'routes') {
    L.polyline(route, { color: '#0e5a4f', weight: 4, opacity: 0.9 }).addTo(routeLayer);
    map.fitBounds(L.latLngBounds(route).pad(0.3), { maxZoom: 15 });
  } else if (view === 'places') {
    places.forEach((pl) => L.circle(pl.point, { radius: 150, color: '#0e5a4f', weight: 1.5, fillColor: '#0e5a4f', fillOpacity: 0.12 }).bindPopup(pl.name).addTo(placesLayer));
    showAll();
  } else showAll();
  renderPanel(view);
}

document.querySelectorAll('.seg-btn').forEach((btn) => btn.addEventListener('click', () => selectView(btn.dataset.view)));
selectView('circle');
window.addEventListener('resize', () => map.invalidateSize());
