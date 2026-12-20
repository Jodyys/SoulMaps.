export function friendlyPingText(message: string): string {
  if (message.startsWith('CHECKIN_REQUEST:')) return 'Minta kabar darimu';
  if (message.startsWith('CHECKIN:')) return message.slice('CHECKIN:'.length).trim();
  if (message.startsWith('BATTERY_LOW:')) return `Baterai tinggal ${message.slice('BATTERY_LOW:'.length)}%`;
  if (message.startsWith('TRIP_START:')) return 'Sedang menuju tujuan';
  if (message.startsWith('TRIP_ARRIVED:')) return 'Sudah tiba di tujuan';
  if (message.startsWith('TRIP_CANCEL:')) return 'Perjalanan selesai';
  if (message.startsWith('NO_SHOW:')) return 'Belum tiba di tujuan';
  if (message.startsWith('SOS:')) return 'Butuh bantuan sekarang';
  return message;
}
