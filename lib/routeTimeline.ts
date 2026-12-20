import type { Place, RoutePoint } from '../components/types';

export type TripSegment = {
  id: string;
  startTime: string;
  endTime: string;
  durationMin: number;
  distanceKm: number;
  avgSpeedKmh: number;
  startLabel: string;
  endLabel: string;
  points: RoutePoint[];
};

export type DayRoute = {
  dateKey: string;
  label: string;
  totalKm: number;
  trips: TripSegment[];
  points: RoutePoint[];
};

function distanceMeters(a: { latitude: number; longitude: number }, b: { latitude: number; longitude: number }) {
  const dLat = (a.latitude - b.latitude) * 111_320;
  const dLng = (a.longitude - b.longitude) * 111_320 * Math.cos(a.latitude * Math.PI / 180);
  return Math.hypot(dLat, dLng);
}

function labelForPoint(point: RoutePoint, places: Place[]) {
  const match = places.find(place => distanceMeters(point, place) <= Math.max(place.radius_m, 150) + 50);
  if (match) return match.name;
  return `${point.latitude.toFixed(4)}, ${point.longitude.toFixed(4)}`;
}

function localDateKey(iso: string) {
  const d = new Date(iso);
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
}

function dayLabel(dateKey: string, lang: 'en' | 'id', now = new Date()) {
  const todayKey = localDateKey(now.toISOString());
  const y = new Date(now);
  y.setDate(y.getDate() - 1);
  const yesterdayKey = localDateKey(y.toISOString());
  if (dateKey === todayKey) return lang === 'id' ? 'Hari ini' : 'Today';
  if (dateKey === yesterdayKey) return lang === 'id' ? 'Kemarin' : 'Yesterday';
  const [yr, mo, dy] = dateKey.split('-').map(Number);
  const date = new Date(yr, mo - 1, dy);
  const weekday = date.toLocaleDateString(lang === 'id' ? 'id-ID' : 'en-US', { weekday: 'short' });
  const md = date.toLocaleDateString(lang === 'id' ? 'id-ID' : 'en-US', { month: 'short', day: 'numeric' });
  return `${weekday} · ${md}`;
}

export function formatClock(iso: string, _lang?: 'en' | 'id') {
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return '';
  return `${String(date.getHours()).padStart(2, '0')}:${String(date.getMinutes()).padStart(2, '0')}`;
}

export function regionForPoints(points: RoutePoint[]) {
  let minLat = points[0].latitude, maxLat = points[0].latitude;
  let minLng = points[0].longitude, maxLng = points[0].longitude;
  for (const p of points) {
    if (p.latitude < minLat) minLat = p.latitude;
    if (p.latitude > maxLat) maxLat = p.latitude;
    if (p.longitude < minLng) minLng = p.longitude;
    if (p.longitude > maxLng) maxLng = p.longitude;
  }
  return {
    latitude: (minLat + maxLat) / 2,
    longitude: (minLng + maxLng) / 2,
    latitudeDelta: Math.max((maxLat - minLat) * 1.5, 0.006),
    longitudeDelta: Math.max((maxLng - minLng) * 1.5, 0.006),
  };
}

export function groupRouteByDay(points: RoutePoint[], places: Place[], lang: 'en' | 'id'): DayRoute[] {
  if (!points.length) return [];
  const byDay = new Map<string, RoutePoint[]>();
  for (const point of points) {
    const key = localDateKey(point.recorded_at);
    const list = byDay.get(key) || [];
    list.push(point);
    byDay.set(key, list);
  }

  return Array.from(byDay.entries())
    .sort((a, b) => (a[0] < b[0] ? 1 : -1))
    .map(([dateKey, dayPoints]) => {
      const trips: TripSegment[] = [];
      let bucket: RoutePoint[] = [];

      const flush = () => {
        if (!bucket.length) return;
        let meters = 0;
        let extent = 0;
        for (let i = 1; i < bucket.length; i++) meters += distanceMeters(bucket[i - 1], bucket[i]);
        const start = bucket[0];
        for (const point of bucket) extent = Math.max(extent, distanceMeters(start, point));
        const end = bucket[bucket.length - 1];
        const durationMin = Math.max(1, Math.round((Date.parse(end.recorded_at) - Date.parse(start.recorded_at)) / 60_000));
        // A stationary phone can trace many kilometres of GPS zigzags.
        const distanceKm = extent >= 750 ? meters / 1000 : 0;
        const avgSpeedKmh = distanceKm >= 0.1 ? Math.min(180, Math.round(distanceKm / (durationMin / 60))) : 0;
        trips.push({
          id: `${dateKey}-${start.recorded_at}`,
          startTime: start.recorded_at,
          endTime: end.recorded_at,
          durationMin,
          distanceKm,
          avgSpeedKmh,
          startLabel: labelForPoint(start, places),
          endLabel: labelForPoint(end, places),
          points: distanceKm > 0 ? bucket : [start, end],
        });
        bucket = [];
      };

      for (const point of dayPoints) {
        if (bucket.length && Date.parse(point.recorded_at) - Date.parse(bucket[bucket.length - 1].recorded_at) > 15 * 60_000) {
          flush();
        }
        bucket.push(point);
      }
      flush();

      const merged: TripSegment[] = [];
      for (const seg of trips) {
        const prev = merged[merged.length - 1];
        const bothStays = prev && prev.distanceKm < 0.1 && seg.distanceKm < 0.1;
        const sameSpot = bothStays && (
          prev.endLabel === seg.endLabel ||
          distanceMeters(prev.points[prev.points.length - 1], seg.points[0]) <= 180
        );
        if (sameSpot) {
          prev.endTime = seg.endTime;
          prev.durationMin = Math.max(1, Math.round((Date.parse(prev.endTime) - Date.parse(prev.startTime)) / 60_000));
          prev.points = [...prev.points, ...seg.points];
        } else {
          merged.push(seg);
        }
      }

      const reversedTrips = merged.reverse();
      const totalKm = reversedTrips.reduce((sum, trip) => sum + trip.distanceKm, 0);
      return { dateKey, label: dayLabel(dateKey, lang), totalKm, trips: reversedTrips, points: dayPoints };
    });
}
