export type Group = { id: string; name: string; invite_code: string; created_by: string };
export type Member = { user_id: string; nickname: string };
export type Position = { user_id: string; latitude: number; longitude: number; updated_at: string; battery_pct?: number | null; battery_charging?: boolean | null; speed_kmh?: number | null };
export type Place = { id: string; name: string; latitude: number; longitude: number; radius_m: number; created_by: string };
export type PlaceEvent = { id: number; user_id: string; place_id: string; kind: 'arrived' | 'left'; occurred_at: string };
export type RoutePoint = { latitude: number; longitude: number; recorded_at: string };
export type Journey = { startedAt: string; distanceKm: number; speedKmh: number };
export type Ping = { id: number; user_id: string; message: string; created_at: string; latitude?: number | null; longitude?: number | null };
