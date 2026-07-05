import type { SearchQuery } from '@delta-hms/shared';
import { apiRequest } from './api';

export interface SearchResult {
  type: string;
  id: string;
  title: string;
  subtitle: string;
  href: string;
}

export interface SearchResponse {
  query: string;
  results: SearchResult[];
  total: number;
}

export interface QuickAction {
  label: string;
  href: string;
  shortcut?: string;
}

export function searchGlobal(token: string, query: SearchQuery) {
  const qs = new URLSearchParams();
  qs.set('q', query.q);
  if (query.limit) qs.set('limit', String(query.limit));
  return apiRequest<SearchResponse>(`/search?${qs.toString()}`, { token });
}

export function fetchQuickActions(token: string) {
  return apiRequest<QuickAction[]>('/search/quick-actions', { token });
}
