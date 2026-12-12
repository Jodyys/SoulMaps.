const radians = degrees => degrees * Math.PI / 180;

function distanceKm(a, b) {
  const lat = radians(b.latitude - a.latitude);
  const lon = radians(b.longitude - a.longitude);
  const value = Math.sin(lat / 2) ** 2 + Math.cos(radians(a.latitude)) * Math.cos(radians(b.latitude)) * Math.sin(lon / 2) ** 2;
  return 6371 * 2 * Math.asin(Math.sqrt(Math.min(1, value)));
}

export function weekRange(offset = 0) {
  const start = new Date();
  start.setHours(0, 0, 0, 0);
  start.setDate(start.getDate() - ((start.getDay() + 6) % 7) - offset * 7);
  const end = new Date(start);
  end.setDate(end.getDate() + 7);
  return { from: start.toISOString(), to: end.toISOString(), label: offset ? 'Minggu lalu' : 'Minggu ini' };
}

export function summarizeDriving(points) {
  const sorted = [...points].sort((a, b) => new Date(a.recorded_at) - new Date(b.recorded_at));
  let distance = 0, topSpeed = 0, trips = 0, tripDistance = 0, lastMovingAt = 0;
  for (let index = 1; index < sorted.length; index++) {
    const previous = sorted[index - 1], current = sorted[index];
    const seconds = (new Date(current.recorded_at) - new Date(previous.recorded_at)) / 1000;
    if (seconds <= 0 || seconds > 600) { if (tripDistance >= 0.8) trips++; tripDistance = 0; continue; }
    const km = distanceKm(previous, current);
    const speed = km / (seconds / 3600);
    if (speed < 20 || speed > 160) { if (lastMovingAt && new Date(current.recorded_at) - lastMovingAt > 600000) { if (tripDistance >= 0.8) trips++; tripDistance = 0; } continue; }
    distance += km;
    topSpeed = Math.max(topSpeed, speed);
    tripDistance += km;
    lastMovingAt = new Date(current.recorded_at).getTime();
  }
  if (tripDistance >= 0.8) trips++;
  return { trips, distanceKm: Math.round(distance * 10) / 10, topSpeedKmh: Math.round(topSpeed), pointCount: sorted.length };
}
