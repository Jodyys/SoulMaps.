export function friendlyPingText(message: string): string {
  if (message.startsWith('CHECKIN_REQUEST:')) return message.slice('CHECKIN_REQUEST:'.length).trim() || 'Kamu lagi dimana bub!';
  if (message.startsWith('CHECKIN:')) return message.slice('CHECKIN:'.length).trim();
  if (message.startsWith('STATUS:')) return message.slice('STATUS:'.length).trim();
  if (message.startsWith('BATTERY_LOW:')) return `Baterai tinggal ${message.slice('BATTERY_LOW:'.length).trim()}%, yuk segera dicas!`;
  if (message.startsWith('LOW_BATTERY:')) {
    const pct = message.match(/\d+/)?.[0];
    return pct ? `Baterai tinggal ${pct}%, yuk segera dicas!` : 'Baterai hampir habis, yuk segera dicas!';
  }
  if (message.startsWith('TRIP_START:')) return 'Sedang menuju tujuan';
  if (message.startsWith('TRIP_ARRIVED:')) return 'Sudah tiba di tujuan';
  if (message.startsWith('TRIP_CANCEL:')) return 'Perjalanan selesai';
  if (message.startsWith('NO_SHOW:')) return 'Belum tiba di tujuan';
  if (message.startsWith('SOS:')) return 'Butuh bantuan sekarang';
  return message;
}
