import type {
  CreateClinicalNoteInput,
  CreateDiagnosisInput,
  CreateEncounterInput,
  Encounter,
  EncounterListQuery,
  UpdateEncounterInput,
  VitalSignInput,
} from '@delta-hms/shared';
import { apiRequest } from './api';

export interface EncounterListResult {
  items: Encounter[];
  total: number;
  page: number;
  limit: number;
  totalPages: number;
}

export interface EncounterDetail extends Encounter {
  vitals: {
    id: string;
    bpSystolic: number | null;
    bpDiastolic: number | null;
    pulse: number | null;
    temperature: number | null;
    weight: number | null;
    height: number | null;
    spO2: number | null;
    recordedAt: string;
  }[];
  notes: {
    id: string;
    type: string;
    content: string;
    isPrivate: boolean;
    author: { id: string; name: string };
    createdAt: string;
  }[];
  diagnoses: {
    id: string;
    code: string | null;
    description: string;
    type: string;
    createdAt: string;
  }[];
}

export function fetchEncounters(token: string, query: EncounterListQuery = { page: 1, limit: 20 }) {
  const qs = new URLSearchParams();
  if (query.q) qs.set('q', query.q);
  if (query.patientId) qs.set('patientId', query.patientId);
  if (query.doctorId) qs.set('doctorId', query.doctorId);
  if (query.status) qs.set('status', query.status);
  qs.set('page', String(query.page ?? 1));
  qs.set('limit', String(query.limit ?? 20));
  return apiRequest<EncounterListResult>(`/encounters?${qs.toString()}`, { token });
}

export function fetchEncounter(token: string, id: string) {
  return apiRequest<EncounterDetail>(`/encounters/${id}`, { token });
}

export function createEncounter(token: string, data: CreateEncounterInput) {
  return apiRequest<Encounter>('/encounters', { method: 'POST', token, body: JSON.stringify(data) });
}

export function updateEncounter(token: string, id: string, data: UpdateEncounterInput) {
  return apiRequest<Encounter>(`/encounters/${id}`, { method: 'PATCH', token, body: JSON.stringify(data) });
}

export function addEncounterVitals(token: string, id: string, data: VitalSignInput) {
  return apiRequest(`/encounters/${id}/vitals`, { method: 'POST', token, body: JSON.stringify(data) });
}

export function addEncounterNote(token: string, id: string, data: CreateClinicalNoteInput) {
  return apiRequest(`/encounters/${id}/notes`, { method: 'POST', token, body: JSON.stringify(data) });
}

export function addEncounterDiagnosis(token: string, id: string, data: CreateDiagnosisInput) {
  return apiRequest(`/encounters/${id}/diagnoses`, { method: 'POST', token, body: JSON.stringify(data) });
}

export function signEncounter(token: string, id: string) {
  return apiRequest<Encounter>(`/encounters/${id}/sign`, { method: 'POST', token });
}
