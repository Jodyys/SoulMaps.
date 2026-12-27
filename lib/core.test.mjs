import test from 'node:test';
import assert from 'node:assert/strict';

function isQuietHours(hour, enabled, body) {
  if (/sos|darurat/i.test(body)) return false;
  if (!enabled) return false;
  return hour >= 23 || hour < 6;
}

function formatDistance(meters) {
  if (meters < 50) return 'Lagi bareng';
  return meters < 1000 ? `${Math.round(meters)} m` : `${(meters / 1000).toFixed(1)} km`;
}

test('quiet hours blocks normal alerts at night but lets SOS through', () => {
  assert.equal(isQuietHours(2, true, 'Tiba di Kosan'), true);
  assert.equal(isQuietHours(23, true, 'Aku aman'), true);
  assert.equal(isQuietHours(14, true, 'Tiba di Kantor'), false);
  assert.equal(isQuietHours(2, false, 'Tiba di Kosan'), false);
  assert.equal(isQuietHours(2, true, 'SOS: Butuh bantuan segera'), false);
});

test('distance label switches to together mode under 50m', () => {
  assert.equal(formatDistance(12), 'Lagi bareng');
  assert.equal(formatDistance(350), '350 m');
  assert.equal(formatDistance(2450), '2.5 km');
});

function formatBatteryPing(msg) {
  if (msg.startsWith('BATTERY_CHARGING:')) {
    const pct = msg.slice('BATTERY_CHARGING:'.length).trim();
    return pct ? `Mulai ngecas HP (${pct}%)` : 'Mulai ngecas HP';
  }
  if (msg.startsWith('BATTERY_LOW:')) {
    return `Baterai tinggal ${msg.slice('BATTERY_LOW:'.length).trim()}%, yuk segera di-charger!`;
  }
  return msg;
}

test('battery charging and low battery pings format cleanly', () => {
  assert.equal(formatBatteryPing('BATTERY_CHARGING:12'), 'Mulai ngecas HP (12%)');
  assert.equal(formatBatteryPing('BATTERY_LOW:12'), 'Baterai tinggal 12%, yuk segera di-charger!');
});
