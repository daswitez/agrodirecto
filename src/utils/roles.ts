import type { UserRole } from '../types/auth';

export const ROLE_LABEL: Record<UserRole, string> = {
  producer: 'Productor',
  buyer:    'Comprador',
  carrier:  'Transportista',
};

export function resolveRole(rawRole: unknown): UserRole | null {
  if (rawRole === 'producer' || rawRole === 'buyer' || rawRole === 'carrier') return rawRole;

  if (typeof rawRole === 'string') {
    const normalized = rawRole.trim().toLowerCase();
    if (normalized === 'productor') return 'producer';
    if (normalized === 'comprador') return 'buyer';
    if (normalized === 'transportista') return 'carrier';
  }

  return null;
}
