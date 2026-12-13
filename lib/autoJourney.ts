import type { Journey, Position } from '../components/types';
type HistoryPoint = { user_id: string; latitude: number; longitude: number; recorded_at: string };

function distanceMeters(a: { latitude: number; longitude: number }, b: { latitude: number; longitude: number }) {
  const lat = (a.latitude - b.latitude) * 111_320;
  const lng = (a.longitude - b.longitude) * 111_320 * Math.cos(a.latitude * Math.PI / 180);
  return Math.hypot(lat, lng);
}

export function detectJourneys(positions: Position[], history: HistoryPoint[], now = Date.now()): Record<string, Journey> {
  const result: Record<string, Journey> = {};
  for (const position of positions) {
    if (now - Date.parse(position.updated_at) > 3 * 60_000) continue;
    const recent = history.filter(point => point.user_id === position.user_id && now - Date.parse(point.recorded_at) < 2 * 60 * 60_000);
    let speed = position.speed_kmh;
    if (speed == null && recent.length) {
      const latest = recent[0];
      const next = distanceMeters(position, latest) >= 50 ? latest : recent[1];
      const from = next === latest ? position : latest;
      if (next) {
        const elapsed = Math.abs(Date.parse(from === position ? position.updated_at : latest.recorded_at) - Date.parse(next.recorded_at));
        if (elapsed >= 15_000 && elapsed <= 10 * 60_000) speed = Math.round(distanceMeters(from, next) / (elapsed / 1000) * 3.6);
      }
    }
    speed ??= 0;
    if (speed < 5) continue;

    let startedAt = position.updated_at;
    let travelled = 0;
    let previous: { latitude: number; longitude: number; recorded_at: string } = { ...position, recorded_at: position.updated_at };
    for (const point of recent) {
      const gap = Date.parse(previous.recorded_at) - Date.parse(point.recorded_at);
      if (gap < 0 || gap > 10 * 60_000) break;
      const meters = distanceMeters(previous, point);
      if (meters < 50 && gap > 2 * 60_000) break;
      travelled += meters;
      startedAt = point.recorded_at;
      previous = point;
    }
    result[position.user_id] = { startedAt, distanceKm: Math.round(travelled / 100) / 10, speedKmh: speed };
  }
  return result;
}
