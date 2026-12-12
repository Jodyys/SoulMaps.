import * as Location from 'expo-location';

const cache = new Map<string, string>();

export function coordKey(latitude: number, longitude: number) {
  return `${latitude.toFixed(4)},${longitude.toFixed(4)}`;
}

export async function reverseAddress(latitude: number, longitude: number): Promise<string | null> {
  const key = coordKey(latitude, longitude);
  if (cache.has(key)) return cache.get(key)!;
  try {
    const results = await Location.reverseGeocodeAsync({ latitude, longitude });
    const first = results[0];
    if (!first) return null;
    const street = first.street || first.name;
    const area = first.district || first.subregion || first.city;
    const label = [street, area].filter(Boolean).join(', ');
    if (label) {
      cache.set(key, label);
      return label;
    }
  } catch {
    // Geocoder unavailable offline or rate-limited; caller falls back to coordinates.
  }
  return null;
}
