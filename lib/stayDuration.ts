type Point = { latitude: number; longitude: number };
type HistoryPoint = Point & { user_id: string; recorded_at: string };
type CurrentPoint = Point & { user_id: string; updated_at: string };

function distanceMeters(a: Point, b: Point) {
  const latitude = (a.latitude - b.latitude) * 111_320;
  const longitude = (a.longitude - b.longitude) * 111_320 * Math.cos(a.latitude * Math.PI / 180);
  return Math.hypot(latitude, longitude);
}

export function stationarySince(current: CurrentPoint[], history: HistoryPoint[], now = Date.now()) {
  const result: Record<string, string> = {};
  for (const position of current) {
    if (now - Date.parse(position.updated_at) > 24 * 60 * 60_000) continue;
    let first: string | undefined;
    let outliers = 0;
    for (const point of history) {
      if (point.user_id !== position.user_id) continue;
      if (distanceMeters(position, point) > 200) {
        outliers += 1;
        if (outliers >= 2) break;
        continue;
      }
      outliers = 0;
      first = point.recorded_at;
    }
    result[position.user_id] = first || position.updated_at;
  }
  return result;
}

export function stayLabel(since?: string, now = Date.now(), lang: 'id' | 'en' = 'id') {
  if (!since) return null;
  const minutes = Math.max(0, Math.floor((now - Date.parse(since)) / 60_000));
  if (!Number.isFinite(minutes)) return null;
  if (minutes < 1) return lang === 'id' ? 'Baru tiba' : 'Just arrived';
  if (minutes < 60) return lang === 'id' ? `Di sini ${minutes} menit` : `Here for ${minutes}m`;
  const hours = Math.floor(minutes / 60);
  const rest = minutes % 60;
  return lang === 'id' ? `Di sini ${hours} jam${rest ? ` ${rest} menit` : ''}` : `Here for ${hours}h${rest ? ` ${rest}m` : ''}`;
}
