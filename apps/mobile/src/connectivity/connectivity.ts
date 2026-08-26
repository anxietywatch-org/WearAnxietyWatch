export type ConnectionStatus = 'online' | 'offline' | 'unknown';
export type DeviceStatus = 'available' | 'unavailable' | 'unknown';
export type SyncStatus = 'synced' | 'pending' | 'unknown';
export type DataFreshness = 'recent' | 'stale' | 'unknown';

export interface ConnectivityState {
  connection: ConnectionStatus;
  device: DeviceStatus;
  sync: SyncStatus;
}

const DEFAULT_RECENT_WINDOW_MS = 15 * 60 * 1000;

export function getDataFreshness(
  timestamp: string | undefined,
  now = Date.now(),
  recentWindowMs = DEFAULT_RECENT_WINDOW_MS,
): DataFreshness {
  if (!timestamp) return 'unknown';
  const parsed = Date.parse(timestamp);
  if (Number.isNaN(parsed)) return 'unknown';
  return now - parsed <= recentWindowMs ? 'recent' : 'stale';
}

export function freshnessLabel(freshness: DataFreshness): string {
  if (freshness === 'recent') return 'Datos recientes';
  if (freshness === 'stale') return 'Datos antiguos';
  return 'Estado desconocido';
}

export function connectionLabel(state: ConnectivityState): string {
  if (state.device === 'unavailable') return 'Reloj no disponible';
  if (state.connection === 'offline') return 'Reloj sin conexión';
  if (state.connection === 'online' && state.device === 'available') return 'Reloj conectado';
  return 'Estado del reloj desconocido';
}

export function syncLabel(status: SyncStatus): string {
  if (status === 'pending') return 'Sincronización pendiente';
  if (status === 'synced') return 'Sincronizado';
  return 'Sincronización desconocida';
}

export function relativeTimeLabel(timestamp: string | undefined, now = Date.now()): string {
  if (!timestamp) return 'Estado desconocido';
  const parsed = Date.parse(timestamp);
  if (Number.isNaN(parsed)) return 'Estado desconocido';
  const minutes = Math.max(0, Math.round((now - parsed) / 60000));
  if (minutes < 60) return `Hace ${minutes} min`;
  const hours = Math.round(minutes / 60);
  return `Hace ${hours} h`;
}
