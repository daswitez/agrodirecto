export type Coordinates = {
  latitude: number;
  longitude: number;
};

export type MapRegion = Coordinates & {
  latitudeDelta: number;
  longitudeDelta: number;
};

// Bounding box aproximado del departamento de Santa Cruz, Bolivia.
// Sirve como validación inicial; NO reemplaza validación con polígonos.
export const SANTA_CRUZ_BOUNDS = {
  north: -13.30,
  south: -20.60,
  west: -65.80,
  east: -57.40,
} as const;

// Plaza 24 de Septiembre, referencia urbana de Santa Cruz de la Sierra.
export const SANTA_CRUZ_CITY_CENTER: Coordinates = {
  latitude: -17.7833,
  longitude: -63.1821,
};

// Alias conservado para pantallas existentes.
export const SANTA_CRUZ_CENTER = SANTA_CRUZ_CITY_CENTER;

export const SANTA_CRUZ_REGION: MapRegion = {
  ...SANTA_CRUZ_CITY_CENTER,
  latitudeDelta: 0.22,
  longitudeDelta: 0.22,
};

export function isValidCoordinates(coords?: Partial<Coordinates> | null): coords is Coordinates {
  if (!coords) return false;
  const { latitude, longitude } = coords;
  return (
    typeof latitude === 'number' &&
    Number.isFinite(latitude) &&
    latitude >= -90 &&
    latitude <= 90 &&
    typeof longitude === 'number' &&
    Number.isFinite(longitude) &&
    longitude >= -180 &&
    longitude <= 180
  );
}

export function isWithinSantaCruz(coords?: Partial<Coordinates> | null): boolean {
  if (!isValidCoordinates(coords)) return false;
  const { latitude, longitude } = coords;

  return (
    latitude <= SANTA_CRUZ_BOUNDS.north &&
    latitude >= SANTA_CRUZ_BOUNDS.south &&
    longitude >= SANTA_CRUZ_BOUNDS.west &&
    longitude <= SANTA_CRUZ_BOUNDS.east
  );
}

export function formatCoordinates(coords?: Partial<Coordinates> | null): string {
  if (!coords) return 'Pendiente de registrar';
  const { latitude, longitude } = coords;

  if (typeof latitude !== 'number' || typeof longitude !== 'number') {
    return 'Pendiente de registrar';
  }

  return `${latitude.toFixed(6)}, ${longitude.toFixed(6)}`;
}

/**
 * Formatea una distancia en kilómetros para mostrar al comprador.
 * Ej: 1.5 → "A 1,5 km" | 12 → "A 12 km"
 */
export function formatDistanceKm(km: number): string {
  const rounded = Math.round(km * 10) / 10;
  const formatted = rounded.toLocaleString('es-BO', { maximumFractionDigits: 1 });
  return `A ${formatted} km`;
}

type DateParts = { year: number; month: number; day: number };

function parseDateOnly(value?: string | null): DateParts | null {
  if (!value) return null;
  const match = /^(\d{4})-(\d{2})-(\d{2})/.exec(value.trim());
  if (!match) return null;

  const year = Number(match[1]);
  const month = Number(match[2]);
  const day = Number(match[3]);
  const date = new Date(Date.UTC(year, month - 1, day));

  if (
    date.getUTCFullYear() !== year ||
    date.getUTCMonth() !== month - 1 ||
    date.getUTCDate() !== day
  ) {
    return null;
  }

  return { year, month, day };
}

function getBoliviaTodayParts(): DateParts {
  const parts = new Intl.DateTimeFormat('en-US', {
    timeZone: 'America/La_Paz',
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  }).formatToParts(new Date());

  const read = (type: Intl.DateTimeFormatPartTypes) => Number(parts.find((part) => part.type === type)?.value);
  return { year: read('year'), month: read('month'), day: read('day') };
}

function toIsoDate({ year, month, day }: DateParts): string {
  return `${year.toString().padStart(4, '0')}-${month.toString().padStart(2, '0')}-${day.toString().padStart(2, '0')}`;
}

function toUtcTimestamp({ year, month, day }: DateParts): number {
  return Date.UTC(year, month - 1, day);
}

export function boliviaTodayIso(): string {
  return toIsoDate(getBoliviaTodayParts());
}

export function availabilityDateAfterDays(days: number): string {
  const today = getBoliviaTodayParts();
  const date = new Date(toUtcTimestamp(today));
  date.setUTCDate(date.getUTCDate() + days);
  return toIsoDate({
    year: date.getUTCFullYear(),
    month: date.getUTCMonth() + 1,
    day: date.getUTCDate(),
  });
}

export function isPreventa(availableFrom?: string | null): boolean {
  const available = parseDateOnly(availableFrom);
  return available ? toIsoDate(available) > boliviaTodayIso() : false;
}

export function availabilityStatusLabel(availableFrom?: string | null): 'Preventa' | 'Disponible' {
  return isPreventa(availableFrom) ? 'Preventa' : 'Disponible';
}

/**
 * Formatea la disponibilidad de una publicación.
 * Si la fecha de inicio ya pasó o es hoy → "Disponible ahora".
 * Si la fecha es futura → "Disponible en X días" o "Disponible desde DD/MM".
 */
export function formatAvailability(from: string, until?: string | null): string {
  const fromParts = parseDateOnly(from);
  if (!fromParts) return 'Fecha por confirmar';

  const todayParts = getBoliviaTodayParts();
  const diffMs = toUtcTimestamp(fromParts) - toUtcTimestamp(todayParts);
  const diffDays = Math.ceil(diffMs / (1000 * 60 * 60 * 24));

  if (diffDays <= 0) {
    return 'Disponible ahora';
  }

  if (diffDays <= 30) {
    return `Disponible en ${diffDays} día${diffDays === 1 ? '' : 's'}`;
  }

  const day = fromParts.day.toString().padStart(2, '0');
  const month = fromParts.month.toString().padStart(2, '0');
  return `Disponible desde ${day}/${month}`;
}
