export type PropertyStatus = 'Mapeado' | 'Em revisão' | 'Descartado';
export type ExecutionStatus = 'Concluída' | 'Em andamento' | 'Com pendências';

export interface Property {
  id: string;
  title: string;
  city: string;
  source: string;
  caseNumber: string;
  lastBid: number;
  minimumBid: number;
  status: PropertyStatus;
}

export interface Execution {
  id: string;
  code: string;
  startedAt: string;
  finishedAt: string;
  status: ExecutionStatus;
  mapped: number;
  inReview: number;
  discarded: number;
  emailNotificationRequested: boolean;
  properties: Property[];
}

export type ExecutionTab = 'summary' | 'properties' | 'files';
export type PropertyFilter = 'Todos' | PropertyStatus;
