import type { HospitalSettings, SystemSettings, UpdateHospitalSettingsInput, UpdateSystemSettingsInput } from '@delta-hms/shared';
import { apiRequest } from './api';

const API_ORIGIN =
  (process.env.NEXT_PUBLIC_API_URL ?? 'http://localhost:4000/api/v1').replace(/\/api\/v1$/, '');

export function resolveAssetUrl(path: string | null): string | null {
  if (!path) return null;
  if (path.startsWith('http')) return path;
  return `${API_ORIGIN}${path}`;
}

export function fetchHospitalSettings(token: string) {
  return apiRequest<HospitalSettings>('/settings/hospital', { token });
}

export function updateHospitalSettings(token: string, data: UpdateHospitalSettingsInput) {
  return apiRequest<HospitalSettings>('/settings/hospital', {
    method: 'PATCH',
    token,
    body: JSON.stringify(data),
  });
}

export function fetchSystemSettings(token: string) {
  return apiRequest<SystemSettings>('/settings/system', { token });
}

export function updateSystemSettings(token: string, data: UpdateSystemSettingsInput) {
  return apiRequest<SystemSettings>('/settings/system', {
    method: 'PATCH',
    token,
    body: JSON.stringify(data),
  });
}

export async function uploadHospitalLogo(token: string, file: File): Promise<HospitalSettings> {
  const form = new FormData();
  form.append('logo', file);

  const res = await fetch(`${process.env.NEXT_PUBLIC_API_URL ?? 'http://localhost:4000/api/v1'}/settings/logo`, {
    method: 'POST',
    headers: { Authorization: `Bearer ${token}` },
    credentials: 'include',
    body: form,
  });

  const body = await res.json();
  if (!res.ok || !body.success) {
    throw new Error(body.error?.message ?? 'Logo upload failed');
  }
  return body.data as HospitalSettings;
}
