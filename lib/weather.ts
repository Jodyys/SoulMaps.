export type WeatherInfo = {
  tempC: number;
  label: string;
  isRain: boolean;
};

const cache = new Map<string, { at: number; info: WeatherInfo }>();

function describeWmo(code: number): { label: string; isRain: boolean } {
  if (code === 0) return { label: 'Cerah', isRain: false };
  if (code <= 3) return { label: 'Berawan', isRain: false };
  if (code <= 48) return { label: 'Berkabut', isRain: false };
  if (code <= 57) return { label: 'Gerimis', isRain: true };
  if (code <= 67 || (code >= 80 && code <= 82)) return { label: 'Hujan', isRain: true };
  if (code >= 95) return { label: 'Hujan petir', isRain: true };
  return { label: 'Berawan', isRain: false };
}

export async function fetchWeather(latitude: number, longitude: number): Promise<WeatherInfo | null> {
  const key = `${latitude.toFixed(2)},${longitude.toFixed(2)}`;
  const hit = cache.get(key);
  if (hit && Date.now() - hit.at < 15 * 60_000) return hit.info;
  try {
    const url = `https://api.open-meteo.com/v1/forecast?latitude=${latitude.toFixed(4)}&longitude=${longitude.toFixed(4)}&current=temperature_2m,weather_code&timezone=auto`;
    const res = await fetch(url);
    if (!res.ok) return null;
    const json = await res.json();
    const temp = json?.current?.temperature_2m;
    const code = json?.current?.weather_code;
    if (typeof temp !== 'number' || typeof code !== 'number') return null;
    const { label, isRain } = describeWmo(code);
    const info: WeatherInfo = { tempC: Math.round(temp), label, isRain };
    cache.set(key, { at: Date.now(), info });
    return info;
  } catch {
    return null;
  }
}
