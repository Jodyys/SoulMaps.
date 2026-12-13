export function normalizeContactPhone(value: string): string | null {
  const compact = value.replace(/[\s().-]/g, '');
  const international = compact.startsWith('08') ? `+62${compact.slice(1)}`
    : compact.startsWith('62') ? `+${compact}` : compact;
  return /^\+[1-9]\d{7,14}$/.test(international) ? international : null;
}

export function whatsAppUrl(phone: string): string {
  return `https://wa.me/${phone.replace(/\D/g, '')}`;
}
