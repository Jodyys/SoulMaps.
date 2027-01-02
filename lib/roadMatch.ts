import type { RoutePoint } from '../components/types';

export type RoadPoint = { latitude: number; longitude: number };
const cache = new Map<string, Promise<RoadPoint[][]>>();
const MAX_REQUESTS_PER_ROUTE = 12;
const distanceCache = new Map<string, Promise<number | null>>();

// OSRM measures the drivable road, while GPS point sums measure chords between samples.
export function roadDistanceKm(points: RoutePoint[]): Promise<number | null> {
  if (points.length < 2) return Promise.resolve(null);
  const step = Math.max(1, Math.ceil((points.length - 1) / 18));
  const sampled = points.filter((_, index) => index % step === 0);
  if (sampled[sampled.length - 1] !== points[points.length - 1]) sampled.push(points[points.length - 1]);
  const key = sampled.map(point => `${point.longitude.toFixed(5)},${point.latitude.toFixed(5)}`).join(';');
  const existing = distanceCache.get(key);
  if (existing) return existing;
  const request = (async () => {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 9000);
    try {
      const response = await fetch(`https://router.project-osrm.org/route/v1/driving/${key}?overview=false&steps=false`, { signal: controller.signal });
      if (!response.ok) return null;
      const data = await response.json() as { code?: string; routes?: { distance?: number }[] };
      const meters = data.code === 'Ok' ? data.routes?.[0]?.distance : undefined;
      return typeof meters === 'number' && Number.isFinite(meters) && meters > 0 ? meters / 1000 : null;
    } catch { return null; }
    finally { clearTimeout(timer); }
  })();
  distanceCache.set(key, request);
  void request.then(value => { if (value === null && distanceCache.get(key) === request) distanceCache.delete(key); });
  if (distanceCache.size > 80) distanceCache.delete(distanceCache.keys().next().value!);
  return request;
}

function meters(a: RoadPoint, b: RoadPoint) {
  const lat = (a.latitude - b.latitude) * 111_320;
  const lon = (a.longitude - b.longitude) * 111_320 * Math.cos(a.latitude * Math.PI / 180);
  return Math.hypot(lat, lon);
}

export function roadMatchChunks(points: RoutePoint[]): RoutePoint[][] {
  const chunks: RoutePoint[][] = [];
  let current: RoutePoint[] = [];
  const flush = () => { if (current.length >= 3 || (current.length === 2 && meters(current[0], current[1]) <= 700)) chunks.push(current); current = []; };
  for (const point of points) {
    if (!Number.isFinite(point.latitude) || !Number.isFinite(point.longitude)) continue;
    const previous = current[current.length - 1];
    if (previous) {
      const gap = Date.parse(point.recorded_at) - Date.parse(previous.recorded_at);
      const distance = meters(previous, point);
      if (gap > 15 * 60_000 || gap < 0 || distance > 2000) flush();
      else if (distance < 12) continue;
    }
    current.push(point);
    if (current.length >= 40) {
      chunks.push(current);
      current = [point];
    }
  }
  flush();
  return chunks.slice(-MAX_REQUESTS_PER_ROUTE);
}

async function fetchOsrm(service: 'match' | 'route', key: string, signal: AbortSignal): Promise<RoadPoint[][]> {
  const params = service === 'route'
    ? 'overview=full&geometries=geojson&steps=false'
    : 'overview=full&geometries=geojson&tidy=true&gaps=split';
  const response = await fetch(`https://router.project-osrm.org/${service}/v1/driving/${key}?${params}`, { signal });
  if (!response.ok) return [];
  const data = await response.json() as {
    code?: string;
    matchings?: { confidence?: number; geometry?: { coordinates?: number[][] } }[];
    routes?: { geometry?: { coordinates?: number[][] } }[];
  };
  if (data.code !== 'Ok') return [];
  const routes = service === 'route' ? data.routes || [] : (data.matchings || []).filter(m => (m.confidence ?? 0) >= 0.25);
  return routes.flatMap(route => {
    const coords = route.geometry?.coordinates || [];
    if (coords.length < 2 || coords.length > 10000) return [];
    const line = coords.filter(pair => pair.length >= 2 && Number.isFinite(pair[0]) && Number.isFinite(pair[1]))
      .map(pair => ({ latitude: pair[1], longitude: pair[0] }));
    return line.length >= 2 ? [line] : [];
  });
}

async function matchChunk(chunk: RoutePoint[]): Promise<RoadPoint[][]> {
  const key = chunk.map(p => `${p.longitude.toFixed(5)},${p.latitude.toFixed(5)}`).join(';');
  const existing = cache.get(key);
  if (existing) return existing;
  const request = (async () => {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 9000);
    try {
      if (chunk.length === 2) return await fetchOsrm('route', key, controller.signal);
      const matched = await fetchOsrm('match', key, controller.signal);
      if (matched.length) return matched;
      // Sparse GPS points (e.g. 1/min) often fail /match; fall back to /route so the line still follows real roads.
      return await fetchOsrm('route', key, controller.signal);
    } catch { return []; }
    finally { clearTimeout(timer); }
  })();
  cache.set(key, request);
  if (cache.size > 60) cache.delete(cache.keys().next().value!);
  return request;
}

export async function matchRoadRoute(points: RoutePoint[]): Promise<RoadPoint[][]> {
  const chunks = roadMatchChunks(points);
  if (!chunks.length) return [];
  const results: RoadPoint[][] = [];
  // Serial requests keep the shared public server load low.
  for (const chunk of chunks) results.push(...await matchChunk(chunk));
  return results;
}
