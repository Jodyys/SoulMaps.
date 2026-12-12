import * as L from 'leaflet';
import 'leaflet/dist/leaflet.css';

export function createMap(onPickPlace) {
  const map = L.map('map', { zoomControl: false }).setView([-6.201, 106.817], 14);
  L.control.zoom({ position: 'bottomright' }).addTo(map);
  L.tileLayer('https://tile.openstreetmap.org/{z}/{x}/{y}.png', {
    attribution: '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors',
    maxZoom: 19,
  }).addTo(map);
  map.on('click', event => onPickPlace({ latitude: event.latlng.lat, longitude: event.latlng.lng }));
  const layer = L.layerGroup().addTo(map);
  let draftMarker;
  let currentPositions = [];

  function icon(label, className, photo) {
    const el = document.createElement('span');
    el.className = className;
    if (photo) { const image = document.createElement('img'); image.src = photo; image.alt = ''; el.append(image); }
    else el.textContent = label;
    return L.divIcon({ className: '', html: el.outerHTML, iconSize: className === 'place-pin' ? [23, 23] : [36, 36], iconAnchor: className === 'place-pin' ? [12, 12] : [18, 18] });
  }

  function draw({ locations, members, places }, route = [], avatars = {}) {
    layer.clearLayers();
    currentPositions = locations;
    places.forEach(place => {
      const center = [place.latitude, place.longitude];
      L.circle(center, { radius: place.radius_m, color: '#39a579', weight: 2, fillColor: '#6bd0a2', fillOpacity: .16 }).addTo(layer);
      const popup = document.createElement('div');
      popup.textContent = place.name;
      L.marker(center, { icon: icon('⌂', 'place-pin') }).bindPopup(popup).addTo(layer);
    });
    locations.forEach((point, index) => {
      const name = members.find(member => member.user_id === point.user_id)?.nickname || 'Anggota';
      const popup = document.createElement('div');
      popup.textContent = `${name} · ${new Date(point.updated_at).toLocaleString('id-ID')}`;
      L.marker([point.latitude, point.longitude], { icon: icon(name.slice(0, 1).toUpperCase(), index === 0 ? 'person-pin' : 'person-pin alt', avatars[point.user_id]) })
        .bindPopup(popup).addTo(layer);
    });
    if (route.length > 1) {
      const line = L.polyline(route.map(point => [point.latitude, point.longitude]), { color: '#e99644', weight: 4 }).addTo(layer);
      map.fitBounds(line.getBounds(), { padding: [40, 40], maxZoom: 16 });
    }
  }

  function setDraft(point) {
    if (draftMarker) map.removeLayer(draftMarker);
    draftMarker = point ? L.marker([point.latitude, point.longitude], { icon: icon('+', 'place-pin') }).addTo(map) : null;
  }

  function center() {
    if (!currentPositions.length) return map.setView([-6.201, 106.817], 14);
    const bounds = L.latLngBounds(currentPositions.map(point => [point.latitude, point.longitude]));
    if (currentPositions.length === 1) map.setView(bounds.getCenter(), 15);
    else map.fitBounds(bounds, { padding: [65, 65], maxZoom: 15 });
  }

  return { draw, setDraft, center, focus: point => map.setView([point.latitude, point.longitude], 16), invalidateSize: () => map.invalidateSize() };
}
