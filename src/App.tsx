import { useEffect, useMemo, useState } from 'react';
import type {
  Execution,
  ExecutionTab,
  Property,
  PropertyFilter,
  PropertyStatus,
} from './models/execution';
import { createDemoExecution, getDemoExecutions } from './services/executionService';

type Page = 'overview' | 'executions' | 'account' | 'details';

const initialExecutions = getDemoExecutions();

function Icon({
  name,
  size = 20,
}: {
  name: string;
  size?: number;
}) {
  const common = {
    width: size,
    height: size,
    viewBox: '0 0 24 24',
    fill: 'none',
    stroke: 'currentColor',
    strokeWidth: 1.8,
    strokeLinecap: 'round' as const,
    strokeLinejoin: 'round' as const,
    'aria-hidden': true as const,
  };

  const paths: Record<string, React.ReactNode> = {
    grid: <><rect x="3" y="3" width="7" height="7" /><rect x="14" y="3" width="7" height="7" /><rect x="3" y="14" width="7" height="7" /><rect x="14" y="14" width="7" height="7" /></>,
    list: <><path d="M8 6h13M8 12h13M8 18h13" /><path d="M3 6h.01M3 12h.01M3 18h.01" /></>,
    account: <><rect x="3" y="4" width="18" height="16" /><path d="M3 10h18M9 10v10" /></>,
    user: <><circle cx="12" cy="8" r="4" /><path d="M5 21v-1a7 7 0 0 1 14 0v1" /></>,
    plus: <><path d="M12 5v14M5 12h14" /></>,
    arrow: <><path d="M5 12h14M13 6l6 6-6 6" /></>,
    back: <><path d="m15 18-6-6 6-6" /></>,
    refresh: <><path d="M20 7v5h-5M4 17v-5h5" /><path d="M5.6 9a7 7 0 0 1 11.6-2L20 12M4 12l2.8 5a7 7 0 0 0 11.6-2" /></>,
    check: <path d="m5 12 4 4L19 6" />,
    clock: <><circle cx="12" cy="12" r="9" /><path d="M12 7v5l3 2" /></>,
    minus: <><circle cx="12" cy="12" r="9" /><path d="M7 12h10" /></>,
    info: <><circle cx="12" cy="12" r="9" /><path d="M12 11v5M12 8h.01" /></>,
    close: <><path d="m18 6-12 12M6 6l12 12" /></>,
    building: <><path d="M4 21h16M6 21V4h12v17M9 8h2m2 0h2m-6 4h2m2 0h2m-6 4h2m2 0h2" /></>,
    sheet: <><rect x="4" y="4" width="16" height="16" /><path d="M4 9h16M4 14h16M9 9v11M14 9v11" /></>,
    file: <><path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z" /><path d="M14 2v6h6M8 13h8m-8 4h8" /></>,
    folder: <><path d="M3 6h7l2 2h9v11H3z" /><path d="M3 8V5a1 1 0 0 1 1-1h5l2 2" /></>,
    logout: <><path d="M10 17l5-5-5-5M15 12H3" /><path d="M12 3h6a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2h-6" /></>,
    mail: <><rect x="3" y="5" width="18" height="14" rx="2" /><path d="m3 7 9 6 9-6" /></>,
    lock: <><rect x="4" y="10" width="16" height="11" rx="2" /><path d="M8 10V7a4 4 0 1 1 8 0v3" /></>,
    sparkle: <><path d="m12 3 1.9 5.8L20 11l-6.1 2.2L12 19l-1.9-5.8L4 11l6.1-2.2L12 3Z" /><path d="m19 14 .9 2.1L22 17l-2.1.9L19 20l-.9-2.1L16 17l2.1-.9L19 14Z" /></>,
  };

  return <svg {...common}>{paths[name] ?? paths.info}</svg>;
}

function Brand({ compact = false }: { compact?: boolean }) {
  return (
    <div className={`brand ${compact ? 'brand-compact' : ''}`}>
      <span className="brand-mark" aria-hidden="true">
        <svg viewBox="0 0 36 36" fill="none">
          <path d="m18 4 13 9-13 9L5 13l13-9Z" />
          <path d="m5 19 13 9 13-9M5 13v6m26-6v6" />
        </svg>
      </span>
      <span className="brand-wordmark">SIMETRIO <small>CAPITAL</small></span>
    </div>
  );
}

function Login({ onLogin }: { onLogin: () => void }) {
  return (
    <main className="login-screen">
      <section className="login-brand-panel">
        <Brand />
        <div className="login-brand-copy">
          <span className="eyebrow"><Icon name="sparkle" size={16} /> INTELIGÊNCIA EM LEILÕES</span>
          <h1>Encontre oportunidades. Acompanhe cada detalhe.</h1>
          <p>Um espaço claro para acompanhar coletas e imóveis em leilões judiciais.</p>
        </div>
        <div className="login-decoration" aria-hidden="true" />
        <span className="login-footer">SIMETRIO CAPITAL · DEMONSTRAÇÃO</span>
      </section>
      <section className="login-form-panel">
        <div className="login-card">
          <div className="login-mobile-brand"><Brand /></div>
          <span className="eyebrow login-eyebrow">BEM-VINDO(A)</span>
          <h2>Acesse sua área</h2>
          <p className="muted login-intro">Entre para acompanhar suas coletas de imóveis.</p>
          <div className="login-demo-notice" role="note">
            <span className="notice-icon"><Icon name="info" size={18} /></span>
            <span><strong>Modo de demonstração</strong><br />Acesso livre, sem senha ou conta externa.</span>
          </div>
          <button className="button button-primary login-button" onClick={onLogin}>
            <Icon name="arrow" /> Entrar na demonstração
          </button>
          <p className="login-privacy"><Icon name="lock" size={15} /> Nenhuma credencial será solicitada.</p>
        </div>
        <span className="login-version">Protótipo de interface · Dados demonstrativos</span>
      </section>
    </main>
  );
}

function EmptyState({
  icon,
  title,
  description,
  action,
}: {
  icon: string;
  title: string;
  description: string;
  action?: React.ReactNode;
}) {
  return (
    <div className="empty-state">
      <span className="empty-icon"><Icon name={icon} size={23} /></span>
      <h3>{title}</h3>
      <p>{description}</p>
      {action}
    </div>
  );
}

function StatusBadge({ status }: { status: Execution['status'] | PropertyStatus }) {
  const className = status === 'Concluída' || status === 'Mapeado'
    ? 'status-success'
    : status === 'Em andamento' || status === 'Em revisão'
      ? 'status-pending'
      : 'status-warning';
  return <span className={`status-badge ${className}`}><span />{status}</span>;
}

function MetricCard({
  icon,
  title,
  value,
  tone,
}: {
  icon: string;
  title: string;
  value: number | string;
  tone: string;
}) {
  return (
    <article className="metric-card panel">
      <span className={`metric-icon ${tone}`}><Icon name={icon} size={21} /></span>
      <div><p>{title}</p><strong>{value}</strong></div>
    </article>
  );
}

function TableHeading({ children }: { children: React.ReactNode }) {
  return <div className="panel-heading">{children}</div>;
}

function ExecutionTable({
  executions,
  onDetails,
  compact = false,
}: {
  executions: Execution[];
  onDetails: (id: string) => void;
  compact?: boolean;
}) {
  return (
    <div className="table-scroll">
      <table className="data-table">
        <thead>
          <tr>
            <th scope="col">Código</th><th scope="col">Início</th><th scope="col">Término</th>
            <th scope="col">Status</th><th scope="col">Mapeados</th><th scope="col">Em revisão</th>
            {!compact && <th scope="col">Descartados</th>}
            <th scope="col">Notificação</th><th scope="col">Ações</th>
          </tr>
        </thead>
        <tbody>
          {executions.map((execution) => (
            <tr key={execution.id}>
              <td><strong className="code">{execution.code}</strong></td>
              <td>{execution.startedAt}</td>
              <td>{execution.finishedAt || '—'}</td>
              <td><StatusBadge status={execution.status} /></td>
              <td>{execution.mapped}</td><td>{execution.inReview}</td>
              {!compact && <td>{execution.discarded}</td>}
              <td>{execution.emailNotificationRequested ? 'Solicitada (mock)' : 'Não solicitada'}</td>
              <td><button className="button button-small button-outline" onClick={() => onDetails(execution.id)}><Icon name="arrow" size={16} /> Detalhes</button></td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

function CollectionModal({
  onClose,
  onStart,
}: {
  onClose: () => void;
  onStart: (notify: boolean) => void;
}) {
  const [notify, setNotify] = useState(false);

  useEffect(() => {
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [onClose]);

  return (
    <div className="modal-backdrop" onMouseDown={(event) => {
      if (event.target === event.currentTarget) onClose();
    }}>
      <section className="modal panel" role="dialog" aria-modal="true" aria-labelledby="modal-title">
        <div className="modal-top">
          <span className="modal-plus"><Icon name="plus" size={22} /></span>
          <button className="icon-button" aria-label="Fechar" onClick={onClose}><Icon name="close" /></button>
        </div>
        <h2 id="modal-title">Nova coleta</h2>
        <p className="muted">Inicie uma nova coleta de imóveis em leilões judiciais. Ao final, a coleta prevê a entrega dos arquivos abaixo.</p>
        <div className="deliverables">
          <h3>Entregas previstas</h3>
          <div><Icon name="sheet" size={18} /> Planilha de imóveis <small>XLSX</small></div>
          <div><Icon name="file" size={18} /> Relatório de coleta <small>PDF</small></div>
          <div><Icon name="file" size={18} /> Relatório de classificação <small>PDF</small></div>
        </div>
        <label className="check-label">
          <input type="checkbox" checked={notify} onChange={(event) => setNotify(event.target.checked)} />
          Receber notificação por e-mail
        </label>
        <div className="modal-actions">
          <button className="button button-outline" onClick={onClose}>Cancelar</button>
          <button className="button button-primary" onClick={() => onStart(notify)}><Icon name="plus" /> Iniciar coleta</button>
        </div>
        <p className="modal-disclaimer">A ação cria uma execução local de demonstração; não inicia processamento real nem envia notificações.</p>
      </section>
    </div>
  );
}

function App() {
  const [isLoggedIn, setIsLoggedIn] = useState(false);
  const [page, setPage] = useState<Page>('overview');
  const [executions, setExecutions] = useState(initialExecutions);
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [selectedTab, setSelectedTab] = useState<ExecutionTab>('summary');
  const [propertyFilter, setPropertyFilter] = useState<PropertyFilter>('Todos');
  const [selectedProperty, setSelectedProperty] = useState<Property | null>(null);
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [toast, setToast] = useState('');
  const [mobileNavOpen, setMobileNavOpen] = useState(false);

  const selectedExecution = executions.find((execution) => execution.id === selectedId) ?? null;
  const latestExecution = executions[0] ?? null;
  const properties = useMemo(() => {
    const allProperties = selectedExecution?.properties ?? [];
    return propertyFilter === 'Todos'
      ? allProperties
      : allProperties.filter((property) => property.status === propertyFilter);
  }, [propertyFilter, selectedExecution]);

  function navigate(nextPage: Page) {
    setPage(nextPage);
    setMobileNavOpen(false);
  }

  function openDetails(id: string) {
    setSelectedId(id);
    setSelectedTab('summary');
    setSelectedProperty(null);
    setPropertyFilter('Todos');
    navigate('details');
  }

  function startDemoExecution(notify: boolean) {
    const execution = createDemoExecution(notify);
    setExecutions((current) => [execution, ...current]);
    setSelectedId(execution.id);
    setIsModalOpen(false);
    navigate('details');
    setToast('Execução de demonstração criada.');
    window.setTimeout(() => setToast(''), 3500);
  }

  if (!isLoggedIn) {
    return <Login onLogin={() => setIsLoggedIn(true)} />;
  }

  const pageTitle = page === 'overview' ? 'Visão geral' : page === 'account' ? 'Conta Microsoft' : 'Execuções';

  return (
    <div className="app-shell">
      {mobileNavOpen && <button className="mobile-nav-scrim" aria-label="Fechar menu" onClick={() => setMobileNavOpen(false)} />}
      <aside className={`sidebar ${mobileNavOpen ? 'sidebar-open' : ''}`}>
        <Brand />
        <p className="nav-caption">ACOMPANHAMENTO</p>
        <nav className="primary-nav" aria-label="Navegação principal">
          <button className={page === 'overview' ? 'nav-item active' : 'nav-item'} onClick={() => navigate('overview')}><Icon name="grid" /> Visão geral</button>
          <button className={page === 'executions' || page === 'details' ? 'nav-item active' : 'nav-item'} onClick={() => navigate('executions')}><Icon name="list" /> Execuções</button>
          <button className={page === 'account' ? 'nav-item active' : 'nav-item'} onClick={() => navigate('account')}><Icon name="account" /> Conta Microsoft</button>
        </nav>
        <div className="sidebar-bottom">
          <span className="demo-pill"><span /> DEMONSTRAÇÃO</span>
          <button className="nav-item logout-item" onClick={() => { setIsLoggedIn(false); setPage('overview'); }}><Icon name="logout" /> Sair</button>
        </div>
      </aside>

      <div className="workspace">
        <header className="topbar">
          <button className="menu-toggle" aria-label="Abrir menu" aria-expanded={mobileNavOpen} onClick={() => setMobileNavOpen(true)}><Icon name="list" /></button>
          <strong>{pageTitle}</strong>
          <button className="account-summary" onClick={() => navigate('account')}>
            <span className="account-avatar"><Icon name="user" /></span>
            <span><strong>Conta Microsoft</strong><small>Conta não identificada</small></span>
          </button>
        </header>

        <main className="main-content">
          {page === 'overview' && (
            <>
              <PageHeader title="Visão geral" description="Acompanhe as coletas de imóveis em leilões judiciais." action={<button className="button button-primary" onClick={() => setIsModalOpen(true)}><Icon name="plus" /> Nova coleta</button>} />
              <section className="overview-feature-grid">
                <article className="latest-card">
                  <div className="latest-art" aria-hidden="true" />
                  <div className="latest-top"><span className="eyebrow">MAIS RECENTE</span><span className="feature-chip">{latestExecution?.status ?? 'Sem execução'}</span></div>
                  <h2>Execução mais recente</h2>
                  {latestExecution ? (
                    <>
                      <p>{latestExecution.code} · {latestExecution.startedAt}</p>
                      <button className="button button-light" onClick={() => openDetails(latestExecution.id)}><Icon name="arrow" /> Ver detalhes</button>
                    </>
                  ) : <><p>A primeira coleta aparecerá aqui.</p><button className="button button-light" disabled><Icon name="arrow" /> Ver detalhes</button></>}
                </article>
                <article className="account-card panel">
                  <div className="account-card-title"><span className="microsoft-mark" aria-label="Microsoft"><i /><i /><i /><i /></span><div><h2>Conta Microsoft</h2><p>Conta vinculada à entrega</p></div></div>
                  <p className="account-unlinked">Nenhuma conta identificada.</p>
                  <button className="button button-outline" onClick={() => navigate('account')}>Gerenciar</button>
                  <small>Vinculação externa não disponível neste protótipo.</small>
                </article>
              </section>

              <section className="section-block">
                <div className="section-heading"><h2>Indicadores da coleta</h2><span>Execução de referência: {latestExecution?.code ?? 'nenhuma'}</span></div>
                <div className="metrics-grid">
                  <MetricCard icon="check" title="Mapeados" value={latestExecution?.mapped ?? '—'} tone="tone-green" />
                  <MetricCard icon="clock" title="Em revisão" value={latestExecution?.inReview ?? '—'} tone="tone-amber" />
                  <MetricCard icon="minus" title="Descartados" value={latestExecution?.discarded ?? '—'} tone="tone-red" />
                </div>
              </section>

              <section className="panel table-panel">
                <TableHeading>
                  <div><h2>Execuções recentes</h2><p>Acompanhe as últimas coletas realizadas.</p></div>
                  <button className="button button-outline" onClick={() => navigate('executions')}><Icon name="arrow" /> Ver todas</button>
                </TableHeading>
                {executions.length
                  ? <ExecutionTable executions={executions.slice(0, 3)} onDetails={openDetails} compact />
                  : <EmptyState icon="folder" title="Nenhuma execução recente" description="Inicie uma coleta para que ela apareça aqui." action={<button className="button button-primary" onClick={() => setIsModalOpen(true)}>Nova coleta</button>} />}
              </section>
            </>
          )}

          {page === 'executions' && (
            <>
              <PageHeader title="Execuções" description="Consulte o histórico das coletas de imóveis." action={<div className="header-actions"><button className="button button-outline" onClick={() => { setExecutions((current) => [...current]); setToast('Lista demonstrativa atualizada.'); window.setTimeout(() => setToast(''), 2500); }}><Icon name="refresh" /> Atualizar</button><button className="button button-primary" onClick={() => setIsModalOpen(true)}><Icon name="plus" /> Nova coleta</button></div>} />
              <section className="panel table-panel history-panel">
                <TableHeading><div><h2>Histórico de execuções</h2><p>Consulte o andamento e o resultado de cada coleta.</p></div></TableHeading>
                {executions.length
                  ? <ExecutionTable executions={executions} onDetails={openDetails} />
                  : <EmptyState icon="folder" title="Nenhuma execução registrada" description="Inicie uma coleta para que ela apareça nesta lista." action={<button className="button button-primary" onClick={() => setIsModalOpen(true)}><Icon name="plus" /> Iniciar coleta</button>} />}
                <div className="table-footer"><span>{executions.length} registro{executions.length === 1 ? '' : 's'} demonstrativo{executions.length === 1 ? '' : 's'}</span><div><button className="button button-outline" disabled><Icon name="back" /> Anterior</button><button className="button button-outline" disabled>Próxima <Icon name="arrow" /></button></div></div>
              </section>
            </>
          )}

          {page === 'account' && (
            <>
              <PageHeader title="Conta Microsoft" description="Informações da conta vinculada à entrega dos arquivos." />
              <section className="account-page-card panel">
                <span className="microsoft-mark microsoft-large" aria-label="Microsoft"><i /><i /><i /><i /></span>
                <div><span className="eyebrow">INTEGRAÇÃO EXTERNA</span><h2>Conta não identificada</h2><p className="muted">A conexão com uma conta Microsoft ainda não está disponível nesta demonstração.</p></div>
                <div className="notice-box"><Icon name="info" /> Nenhuma autenticação ou conexão com serviços externos é realizada pelo protótipo.</div>
                <button className="button button-outline" disabled title="Disponível quando a integração for implementada"><Icon name="account" /> Gerenciar conta</button>
              </section>
            </>
          )}

          {page === 'details' && (
            <>
              <button className="back-link" onClick={() => navigate('executions')}><Icon name="back" size={18} /> Voltar para execuções</button>
              <PageHeader title="Detalhes da execução" description={`Código da execução: ${selectedExecution?.code ?? '—'}`} aside={<span className="selection-chip"><Icon name="info" size={16} /> {selectedExecution ? selectedExecution.status : 'Sem execução selecionada'}</span>} />
              <div className="tabs panel" role="tablist" aria-label="Seções da execução">
                <button role="tab" aria-selected={selectedTab === 'summary'} className={selectedTab === 'summary' ? 'tab active' : 'tab'} onClick={() => setSelectedTab('summary')}>Resumo</button>
                <button role="tab" aria-selected={selectedTab === 'properties'} className={selectedTab === 'properties' ? 'tab active' : 'tab'} onClick={() => setSelectedTab('properties')}>Imóveis</button>
                <button role="tab" aria-selected={selectedTab === 'files'} className={selectedTab === 'files' ? 'tab active' : 'tab'} onClick={() => setSelectedTab('files')}>Arquivos e entrega</button>
              </div>

              {selectedTab === 'summary' && (
                <div role="tabpanel" className="detail-content">
                  <section className="panel detail-meta">
                    <div><span>Solicitada em</span><strong>{selectedExecution?.startedAt ?? '—'}</strong></div>
                    <div><span>Iniciada em</span><strong>{selectedExecution?.startedAt ?? '—'}</strong></div>
                    <div><span>Finalizada em</span><strong>{selectedExecution?.finishedAt ?? '—'}</strong></div>
                    <div><span>Notificação por e-mail</span><strong>{selectedExecution ? selectedExecution.emailNotificationRequested ? 'Solicitada (mock)' : 'Não solicitada' : '—'}</strong></div>
                  </section>
                  <div className="metrics-grid">
                    <MetricCard icon="check" title="Mapeados" value={selectedExecution?.mapped ?? '—'} tone="tone-green" />
                    <MetricCard icon="clock" title="Em revisão" value={selectedExecution?.inReview ?? '—'} tone="tone-amber" />
                    <MetricCard icon="minus" title="Descartados" value={selectedExecution?.discarded ?? '—'} tone="tone-red" />
                  </div>
                  <div className="summary-grid">
                    <section className="panel stages-card"><h2>Etapas da coleta</h2><p className="muted">Acompanhe o avanço da execução.</p>
                      {['Coleta de imóveis', 'Classificação dos imóveis', 'Preparação dos arquivos', 'Entrega dos arquivos'].map((stage, index) => <div className="stage-row" key={stage}><span className="stage-icon"><Icon name={selectedExecution ? 'check' : 'clock'} size={16} /></span><span>{stage}</span><small>{selectedExecution && index < 3 ? 'Concluída' : selectedExecution ? 'Pendente' : '—'}</small></div>)}
                    </section>
                    <section className="panel issues-card"><h2>Pendências</h2><p className="muted">Veja o que precisa de atenção.</p>
                      <div className={selectedExecution?.status === 'Com pendências' ? 'warning-box' : 'notice-box'}><Icon name="info" />{selectedExecution?.status === 'Com pendências' ? 'Há itens demonstrativos aguardando revisão.' : selectedExecution ? 'Nenhuma pendência registrada nesta demonstração.' : 'Selecione uma execução para consultar as pendências.'}</div>
                    </section>
                  </div>
                </div>
              )}

              {selectedTab === 'properties' && (
                <div role="tabpanel" className="detail-content">
                  <div className="filter-row" aria-label="Filtrar imóveis">
                    {(['Todos', 'Mapeado', 'Em revisão', 'Descartado'] as PropertyFilter[]).map((filter) => <button key={filter} className={propertyFilter === filter ? 'filter-chip active' : 'filter-chip'} onClick={() => setPropertyFilter(filter)}>{filter}</button>)}
                  </div>
                  <section className="panel table-panel">
                    <TableHeading><div><h2>Imóveis da execução</h2><p>Consulte os imóveis coletados e suas informações.</p></div></TableHeading>
                    {properties.length ? (
                      <>
                        <div className="table-scroll"><table className="data-table property-table">
                          <thead><tr><th>Título</th><th>Cidade</th><th>Fonte</th><th>CNJ</th><th>Última praça</th><th>Mínimo</th><th>Status</th><th>Ações</th></tr></thead>
                          <tbody>{properties.map((property) => <tr key={property.id}><td><strong>{property.title}</strong></td><td>{property.city}</td><td>{property.source}</td><td>{property.caseNumber}</td><td>{formatCurrency(property.lastBid)}</td><td>{formatCurrency(property.minimumBid)}</td><td><StatusBadge status={property.status} /></td><td><button className="button button-small button-outline" onClick={() => setSelectedProperty(property)}>Ver informações</button></td></tr>)}</tbody>
                        </table></div>
                        <div className="property-preview">{selectedProperty ? <><div><span className="eyebrow">IMÓVEL SELECIONADO</span><h3>{selectedProperty.title}</h3><p>{selectedProperty.city} · Processo {selectedProperty.caseNumber}</p></div><StatusBadge status={selectedProperty.status} /></> : <span>Selecione um imóvel para ver as informações.</span>}</div>
                      </>
                    ) : <EmptyState icon="building" title="Nenhum imóvel para exibir" description={selectedExecution ? 'Não há imóveis nesta categoria para a execução selecionada.' : 'Selecione uma execução para consultar os imóveis ou altere a classificação.'} />}
                  </section>
                </div>
              )}

              {selectedTab === 'files' && (
                <div role="tabpanel" className="detail-content">
                  <div className="section-heading files-heading"><div><h2>Arquivos da coleta</h2><p>Planilha e relatórios previstos para a execução.</p></div><button className="button button-outline" disabled><Icon name="folder" /> Abrir pasta</button></div>
                  <div className="file-grid">
                    <FileCard icon="sheet" title="Planilha de imóveis" format="XLSX" description="Lista consolidada dos imóveis coletados." />
                    <FileCard icon="file" title="Relatório de coleta" format="PDF" description="Registro do processamento da coleta." />
                    <FileCard icon="file" title="Relatório de classificação" format="PDF" description="Registro das classificações e pendências." />
                  </div>
                  <section className="panel delivery-card"><span className="metric-icon tone-amber"><Icon name="clock" /></span><div><h2>Entrega não disponível</h2><p className="muted">{selectedExecution ? 'A entrega de arquivos ainda não está conectada neste protótipo.' : 'Selecione uma execução para consultar a entrega dos arquivos.'}</p></div><button className="button button-outline" disabled><Icon name="refresh" /> Tentar entrega novamente</button></section>
                  <p className="file-note"><Icon name="info" size={16} /> Os arquivos são apenas previstos; não há geração, download ou integração com OneDrive neste mock.</p>
                </div>
              )}
            </>
          )}
        </main>
      </div>
      {isModalOpen && <CollectionModal onClose={() => setIsModalOpen(false)} onStart={startDemoExecution} />}
      {toast && <div className="toast" role="status"><Icon name="check" /> {toast}</div>}
    </div>
  );
}

function PageHeader({
  title,
  description,
  action,
  aside,
}: {
  title: string;
  description: string;
  action?: React.ReactNode;
  aside?: React.ReactNode;
}) {
  return (
    <div className="page-header">
      <div><h1>{title}</h1><p>{description}</p></div>
      {action ?? aside}
    </div>
  );
}

function FileCard({
  icon,
  title,
  format,
  description,
}: {
  icon: string;
  title: string;
  format: string;
  description: string;
}) {
  return (
    <article className="panel file-card">
      <div className="file-card-top"><span className={`file-icon ${format === 'XLSX' ? 'tone-green' : ''}`}><Icon name={icon} /></span><span className="format-tag">{format}</span></div>
      <h3>{title}</h3><p>{description}</p><button className="button button-outline" disabled><Icon name="folder" /> Abrir arquivo</button>
    </article>
  );
}

function formatCurrency(value: number): string {
  return new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL', maximumFractionDigits: 0 }).format(value);
}

export default App;
