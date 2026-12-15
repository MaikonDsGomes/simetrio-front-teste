import type { Execution } from '../models/execution';

const demoExecutions: Execution[] = [
  {
    id: 'exec-2026-041',
    code: 'SIM-2026-041',
    startedAt: '15 dez. 2026, 09:14',
    finishedAt: '15 dez. 2026, 09:19',
    status: 'Concluída',
    mapped: 2,
    inReview: 1,
    discarded: 1,
    emailNotificationRequested: true,
    properties: [
      {
        id: 'imovel-1',
        title: 'Apartamento próximo ao Parque Central',
        city: 'São Paulo, SP',
        source: 'Leilão judicial',
        caseNumber: '1002345-12.2024.8.26.0100',
        lastBid: 420000,
        minimumBid: 315000,
        status: 'Mapeado',
      },
      {
        id: 'imovel-2',
        title: 'Casa residencial no Jardim das Flores',
        city: 'Campinas, SP',
        source: 'Leilão judicial',
        caseNumber: '1016789-42.2023.8.26.0114',
        lastBid: 285000,
        minimumBid: 199500,
        status: 'Em revisão',
      },
      {
        id: 'imovel-3',
        title: 'Sala comercial no Centro',
        city: 'Santos, SP',
        source: 'Leilão judicial',
        caseNumber: '0008812-31.2022.8.26.0562',
        lastBid: 160000,
        minimumBid: 112000,
        status: 'Descartado',
      },
    ],
  },
  {
    id: 'exec-2026-040',
    code: 'SIM-2026-040',
    startedAt: '12 dez. 2026, 14:32',
    finishedAt: '12 dez. 2026, 14:37',
    status: 'Com pendências',
    mapped: 1,
    inReview: 2,
    discarded: 0,
    emailNotificationRequested: false,
    properties: [
      {
        id: 'imovel-4',
        title: 'Terreno residencial no Vale Verde',
        city: 'Jundiaí, SP',
        source: 'Leilão judicial',
        caseNumber: '1021034-08.2024.8.26.0309',
        lastBid: 198000,
        minimumBid: 138600,
        status: 'Mapeado',
      },
    ],
  },
];

export function getDemoExecutions(): Execution[] {
  return demoExecutions;
}

export function createDemoExecution(emailNotificationRequested: boolean): Execution {
  const now = new Date();
  const date = new Intl.DateTimeFormat('pt-BR', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  }).format(now);
  const code = `SIM-${now.getFullYear()}-${String(now.getTime()).slice(-3)}`;

  return {
    id: `exec-${now.getTime()}`,
    code,
    startedAt: date,
    finishedAt: date,
    status: 'Concluída',
    mapped: 0,
    inReview: 0,
    discarded: 0,
    emailNotificationRequested,
    properties: [],
  };
}
