import type { RolePermissionsResponse, UpdateRolePermissionsInput } from '@delta-hms/shared';
import { apiRequest } from './api';

export interface RoleSummary {
  id: string;
  code: string;
  name: string;
  description: string | null;
}

export function fetchRoles(token: string) {
  return apiRequest<RoleSummary[]>('/roles', { token });
}

export function fetchRolePermissions(token: string, roleId: string) {
  return apiRequest<RolePermissionsResponse>(`/roles/${roleId}/permissions`, { token });
}

export function updateRolePermissions(
  token: string,
  roleId: string,
  data: UpdateRolePermissionsInput,
) {
  return apiRequest<RolePermissionsResponse>(`/roles/${roleId}/permissions`, {
    method: 'PUT',
    token,
    body: JSON.stringify(data),
  });
}
