export interface AuthUser {
  id: string;
  role: 'parent' | 'kid';
  name: string;
  email: string | null;
  username: string | null;
  parentId: string | null;
}

export interface Kid {
  id: string;
  name: string;
  username: string;
  age: number;
  color: string;
  coordinate: { latitude: number; longitude: number } | null;
  safe: boolean;
  lastSeen: number | null;
}

export interface Zone {
  id: string;
  name: string;
  color: string;
  coordinates: Array<{ latitude: number; longitude: number }>;
}

export interface AppEvent {
  id: string;
  type: 'zone_enter' | 'zone_exit' | 'panic';
  message: string;
  kidId: string;
  zoneId: string | null;
  createdAt: number;
}

export interface KidLocationUpdate {
  kidId: string;
  latitude: number;
  longitude: number;
  timestamp: number;
  safe: boolean;
}

export const STALE_THRESHOLD_MS = 10 * 60 * 1000;

export const isKidStale = (kid: Kid): boolean =>
  kid.lastSeen == null || Date.now() - kid.lastSeen > STALE_THRESHOLD_MS;

export function timeAgo(ts: number): string {
  const min = Math.floor((Date.now() - ts) / 60000);
  if (min < 1) return 'Ahora';
  if (min < 60) return `Hace ${min} min`;
  const h = Math.floor(min / 60);
  if (h < 24) return `Hace ${h}h`;
  return `Hace ${Math.floor(h / 24)}d`;
}
