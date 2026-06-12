import type { UserRole } from '../types/auth';

export function isRoleAllowed(currentRole: UserRole | null | undefined, allowedRoles: UserRole[]) {
  if (!currentRole) return false;
  return allowedRoles.includes(currentRole);
}
