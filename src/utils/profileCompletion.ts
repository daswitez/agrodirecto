import type { Profile, UserRole } from '../types/auth';

type CompletionResult = {
  completed: number;
  total: number;
  percentage: number;
  missing: string[];
};

type PublishReadinessResult = {
  canPublish: boolean;
  missing: string[];
};

type Requirement = {
  key: keyof Profile;
  label: string;
};

const COMMON_REQUIREMENTS: Requirement[] = [
  { key: 'full_name', label: 'Nombre completo' },
  { key: 'phone', label: 'Teléfono' },
  { key: 'department', label: 'Departamento' },
  { key: 'municipality', label: 'Municipio' },
];

const ROLE_REQUIREMENTS: Record<UserRole, Requirement[]> = {
  producer: [
    { key: 'farm_name', label: 'Nombre del predio' },
    { key: 'production_type', label: 'Rubro productivo' },
    { key: 'cultivated_area_ha', label: 'Superficie cultivada (ha)' },
    { key: 'estimated_capacity_kg', label: 'Capacidad estimada (kg)' },
    { key: 'latitude', label: 'Latitud' },
    { key: 'longitude', label: 'Longitud' },
  ],
  buyer: [
    { key: 'company_name', label: 'Empresa' },
    { key: 'buyer_type', label: 'Tipo de comprador' },
    { key: 'monthly_demand_kg', label: 'Demanda mensual (kg)' },
    { key: 'coverage_area', label: 'Cobertura' },
  ],
  carrier: [
    { key: 'company_name', label: 'Empresa' },
    { key: 'fleet_size', label: 'Tamaño de flota' },
    { key: 'capacity_kg', label: 'Capacidad (kg)' },
    { key: 'coverage_area', label: 'Cobertura' },
  ],
};

const PRODUCER_PUBLISH_REQUIREMENTS: Requirement[] = [
  { key: 'full_name', label: 'Nombre completo' },
  { key: 'phone', label: 'Teléfono' },
  { key: 'department', label: 'Departamento' },
  { key: 'province', label: 'Provincia' },
  { key: 'municipality', label: 'Municipio' },
  { key: 'farm_name', label: 'Nombre del predio' },
  { key: 'production_type', label: 'Rubro productivo' },
  { key: 'cultivated_area_ha', label: 'Superficie cultivada (ha)' },
  { key: 'estimated_capacity_kg', label: 'Capacidad estimada (kg)' },
  { key: 'latitude', label: 'Latitud' },
  { key: 'longitude', label: 'Longitud' },
];

function hasValue(value: unknown): boolean {
  if (typeof value === 'string') return value.trim().length > 0;
  if (typeof value === 'number') return !Number.isNaN(value);
  if (typeof value === 'boolean') return true;
  return value !== null && value !== undefined;
}

function collectMissing(profile: Profile, requirements: Requirement[]) {
  return requirements
    .filter((item) => !hasValue(profile[item.key]))
    .map((item) => item.label);
}

export function getProfileCompletion(profile: Profile | null | undefined): CompletionResult {
  if (!profile) {
    return { completed: 0, total: 0, percentage: 0, missing: [] };
  }

  const requirements = [...COMMON_REQUIREMENTS, ...ROLE_REQUIREMENTS[profile.role]];
  const missing = collectMissing(profile, requirements);

  const total = requirements.length;
  const completed = total - missing.length;
  const percentage = total === 0 ? 0 : Math.round((completed / total) * 100);

  return { completed, total, percentage, missing };
}

export function getProducerPublishReadiness(profile: Profile | null | undefined): PublishReadinessResult {
  if (!profile || profile.role !== 'producer') {
    return { canPublish: false, missing: ['Perfil de productor no disponible'] };
  }

  const missing = collectMissing(profile, PRODUCER_PUBLISH_REQUIREMENTS);

  return {
    canPublish: missing.length === 0,
    missing,
  };
}
