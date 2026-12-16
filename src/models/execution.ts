export type RunStatus = 'queued' | 'collecting' | 'analyzing' | 'uploading' | 'completed' | 'partial' | 'failed';
export type Classification = 'mapeado' | 'revisao' | 'descartado';
export type EmailStatus = 'pending' | 'not_requested' | 'sent' | 'failed';

export interface RunSummary {
  itens?: Partial<Record<Classification, number>>;
  pipeline?: string;
  trigger?: string;
  deliveries?: Record<string, 'accepted' | 'failed'>;
}
export interface RunListItem {
  id: string; status: RunStatus; requested_at: string; completed_at: string | null;
  summary: RunSummary; email_status: EmailStatus;
}
export interface Artifact {
  kind: 'excel' | 'pdf_mapeados' | 'pdf_revisao';
  file_name: string; web_url: string; size_bytes: number;
}
export interface RunDetail extends RunListItem {
  started_at: string | null; error: string | null;
  onedrive_folder_url: string | null; artifacts: Artifact[];
}
export interface RunItem {
  id: string; classification: Classification; source: string; lot_code: string;
  listing_url: string; title: string; city: string; object: string; cnj: string;
  case_class: string; auction_status: string; last_stage_date: string;
  last_stage_minimum: string; reason: string; source_links: string[];
}
export interface MicrosoftStatus { connected: boolean; email?: string; connected_at?: string }
export const activeStatuses: RunStatus[] = ['queued', 'collecting', 'analyzing', 'uploading'];
export const statusLabels: Record<RunStatus, string> = {
  queued: 'Na fila', collecting: 'Coletando', analyzing: 'Analisando',
  uploading: 'Enviando arquivos', completed: 'Concluída', partial: 'Parcial', failed: 'Falhou',
};
export const classificationLabels: Record<Classification, string> = {
  mapeado: 'Mapeado', revisao: 'Em revisão', descartado: 'Descartado',
};
