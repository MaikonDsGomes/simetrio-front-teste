import { apiRequest } from './http';
import type { MicrosoftStatus, RunDetail, RunItem, RunListItem } from '../models/execution';

export const listRuns = (limit = 25, offset = 0) =>
  apiRequest<RunListItem[]>(`/runs?limit=${limit}&offset=${offset}`);
export const getRun = (id: string) => apiRequest<RunDetail>(`/runs/${encodeURIComponent(id)}`);
export const listItems = (id: string, classification: string, limit = 100, offset = 0) =>
  apiRequest<RunItem[]>(`/runs/${encodeURIComponent(id)}/items?limit=${limit}&offset=${offset}${classification ? `&classification=${classification}` : ''}`);
export const createRun = (notify_email: boolean, idempotencyKey: string) =>
  apiRequest<RunListItem>('/runs', {
    method: 'POST', headers: { 'Idempotency-Key': idempotencyKey }, body: JSON.stringify({ notify_email }),
  });
export const retryDelivery = (id: string) =>
  apiRequest<{ id: string; status: string }>(`/runs/${encodeURIComponent(id)}/retry-delivery`, { method: 'POST' });
export const microsoftStatus = () => apiRequest<MicrosoftStatus>('/microsoft/status');
export const microsoftConnect = () => apiRequest<{ authorization_url: string }>('/microsoft/connect');
export const microsoftDisconnect = () => apiRequest<void>('/microsoft/disconnect', { method: 'DELETE' });
