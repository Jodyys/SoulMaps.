export type DrivingPoint = {
  user_id: string;
  latitude: number;
  longitude: number;
  recorded_at: string;
};

export type DrivingSummary = {
  userId: string;
  drives: number;
  distanceKm: number;
  topSpeedKmh: number;
  speedAlerts: number;
  safetyScore: number;
  minutes: number;
  tripPoints: DrivingPoint[][];
};

const PHONE_DRIVE_KEY = 'soulmaps-phone-drive-events';

export function recordPhoneDrivingUse() {
  try {
    const raw = localStorage.getItem(PHONE_DRIVE_KEY);
    const list: number[] = raw ? JSON.parse(raw) : [];
    const now = Date.now();
    if (list.length && now - list[list.length - 1] < 5 * 60_000) return;
    const weekAgo = now - 7 * 86400_000;
    const next = [...list.filter(t => t >= weekAgo), now];
    localStorage.setItem(PHONE_DRIVE_KEY, JSON.stringify(next));
  } catch {}
}

export function getWeeklyPhoneDrivingCount(): number {
  try {
    const raw = localStorage.getItem(PHONE_DRIVE_KEY);
    const list: number[] = raw ? JSON.parse(raw) : [];
    const weekAgo = Date.now() - 7 * 86400_000;
    return list.filter(t => t >= weekAgo).length;
  } catch {
    return 0;
  }
}

export function weekBounds(weeksAgo: number, now = new Date()) {
  const start = new Date(now);
  start.setHours(0, 0, 0, 0);
  start.setDate(start.getDate() - ((start.getDay() + 6) % 7) - weeksAgo * 7);
  const end = new Date(start);
  end.setDate(end.getDate() + 7);
  return { start, end };
}

function distanceKm(a: DrivingPoint, b: DrivingPoint) {
  const rad = Math.PI / 180;
  const lat = (b.latitude - a.latitude) * rad;
  const lng = (b.longitude - a.longitude) * rad;
  const haversine = Math.sin(lat / 2) ** 2
    + Math.cos(a.latitude * rad) * Math.cos(b.latitude * rad) * Math.sin(lng / 2) ** 2;
  return 12742 * Math.asin(Math.min(1, Math.sqrt(haversine)));
}

export function summarizeDriving(points: DrivingPoint[], userIds: string[]): DrivingSummary[] {
  return userIds.map(userId => {
    const own = points.filter(point => point.user_id === userId)
      .sort((a, b) => Date.parse(a.recorded_at) - Date.parse(b.recorded_at));
    let drives = 0;
    let distance = 0;
    let topSpeed = 0;
    let speedAlerts = 0;
    let minutes = 0;
    let tripStart = 0;
    let lastMove = 0;
    let tripDistance = 0;
    let tripTopSpeed = 0;
    let tripSpeedAlerts = 0;
    let movingSamples = 0;
    let tripExtent = 0;
    let tripOrigin: DrivingPoint | null = null;
    let currentTrip: DrivingPoint[] = [];
    const tripPoints: DrivingPoint[][] = [];

    const finish = () => {
      if (movingSamples >= 3 && tripDistance >= 1 && tripExtent >= 0.75 && lastMove - tripStart >= 3 * 60_000) {
        drives++;
        distance += tripDistance;
        topSpeed = Math.max(topSpeed, tripTopSpeed);
        speedAlerts += tripSpeedAlerts;
        minutes += Math.round((lastMove - tripStart) / 60_000);
        tripPoints.push(currentTrip);
      }
      tripStart = 0;
      lastMove = 0;
      tripDistance = 0;
      tripTopSpeed = 0;
      tripSpeedAlerts = 0;
      movingSamples = 0;
      tripExtent = 0;
      tripOrigin = null;
      currentTrip = [];
    };

    for (let i = 1; i < own.length; i++) {
      const previous = own[i - 1];
      const current = own[i];
      const currentTime = Date.parse(current.recorded_at);
      const elapsed = (currentTime - Date.parse(previous.recorded_at)) / 1000;
      if (!Number.isFinite(elapsed) || elapsed < 10 || elapsed > 10 * 60) { finish(); continue; }
      const segmentKm = distanceKm(previous, current);
      const speed = segmentKm / (elapsed / 3600);
      if (!Number.isFinite(speed) || speed > 160) { finish(); continue; }
      if (speed < 18) {
        if (lastMove && currentTime - lastMove > 5 * 60_000) finish();
        continue;
      }
      if (lastMove && currentTime - lastMove > 10 * 60_000) finish();
      if (!movingSamples) { tripStart = Date.parse(previous.recorded_at); tripOrigin = previous; currentTrip = [previous]; }
      lastMove = currentTime;
      currentTrip.push(current);
      tripDistance += segmentKm;
      if (tripOrigin) tripExtent = Math.max(tripExtent, distanceKm(tripOrigin, current));
      tripTopSpeed = Math.max(tripTopSpeed, speed);
      if (speed > 90) tripSpeedAlerts++;
      movingSamples++;
    }
    finish();

    const safetyScore = drives === 0 ? 100 : Math.max(40, 100 - speedAlerts * 10 - (topSpeed > 105 ? 8 : 0));
    return { userId, drives, distanceKm: Math.round(distance * 10) / 10, topSpeedKmh: Math.round(topSpeed), speedAlerts, safetyScore, minutes, tripPoints };
  });
}
