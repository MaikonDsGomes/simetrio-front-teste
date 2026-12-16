import { useCallback, useEffect, useState } from 'react';
import type { Classification, MicrosoftStatus, RunDetail, RunItem, RunListItem, RunStatus } from './models/execution';
import { activeStatuses, classificationLabels, statusLabels } from './models/execution';
import { createRun, getRun, listItems, listRuns, microsoftConnect, microsoftDisconnect, microsoftStatus, retryDelivery } from './services/executionService';
import { ApiError, login, logout, register, setSessionExpiredHandler } from './services/http';

type Page = 'overview' | 'executions' | 'account' | 'details';
const PAGE_SIZE = 25;
const ITEM_SIZE = 100;
const message = (error: unknown) => error instanceof Error ? error.message : 'Não foi possível concluir a operação.';
const shortId = (id: string) => id.slice(0, 8).toUpperCase();
const dateTime = (value?: string | null) => value ? new Intl.DateTimeFormat('pt-BR', {
  timeZone: 'America/Sao_Paulo', dateStyle: 'short', timeStyle: 'short',
}).format(new Date(`${value.replace(/Z$/, '')}Z`)) : '—';
const count = (run: RunListItem | RunDetail | null, kind: Classification) => run?.summary?.itens?.[kind] ?? 0;
const active = (status: RunStatus) => activeStatuses.includes(status);
const emailLabel = (status: RunListItem['email_status']) => ({
  pending: 'Pendente', not_requested: 'Não solicitada', sent: 'Aceita pelo Microsoft Graph', failed: 'Falhou',
})[status];

function Brand() {
  return <div className="brand"><span className="brand-mark">◆</span><span className="brand-wordmark">SIMETRIO <small>CAPITAL</small></span></div>;
}
function Badge({ status }: { status: RunStatus | Classification }) {
  const label = status in statusLabels ? statusLabels[status as RunStatus] : classificationLabels[status as Classification];
  const tone = status === 'completed' || status === 'mapeado' ? 'status-success'
    : status === 'partial' || status === 'failed' || status === 'descartado' ? 'status-warning' : 'status-pending';
  return <span className={`status-badge ${tone}`}><span />{label}</span>;
}
function Metric({ label, value }: { label: string; value: number }) {
  return <article className="metric-card panel"><div><p>{label}</p><strong>{value}</strong></div></article>;
}
function Notice({ children, warning = false }: { children: React.ReactNode; warning?: boolean }) {
  return <div className={warning ? 'warning-box' : 'notice-box'} role={warning ? 'alert' : 'status'}>{children}</div>;
}

function Login({ onSuccess, notice }: { onSuccess: (email: string) => void; notice?: string }) {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [mode, setMode] = useState<'login' | 'register'>('login');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  async function submit(event: React.FormEvent) {
    event.preventDefault(); setBusy(true); setError('');
    try {
      if (mode === 'login') await login(email, password);
      else await register(email, password);
      onSuccess(email.trim().toLowerCase());
    } catch (reason) { setError(message(reason)); }
    finally { setBusy(false); }
  }
  return <main className="login-screen">
    <section className="login-brand-panel"><Brand /><div className="login-brand-copy"><span className="eyebrow">INTELIGÊNCIA EM LEILÕES</span><h1>Encontre oportunidades. Acompanhe cada detalhe.</h1><p>Coletas e imóveis em leilões judiciais em um só lugar.</p></div></section>
    <section className="login-form-panel"><form className="login-card" onSubmit={submit}>
      <div className="login-mobile-brand"><Brand /></div><span className="eyebrow login-eyebrow">BEM-VINDO(A)</span>
      <h2>{mode === 'login' ? 'Acesse sua área' : 'Criar conta'}</h2>
      <label className="field-label">E-mail<input type="email" autoComplete="email" required value={email} onChange={event => setEmail(event.target.value)} /></label>
      <label className="field-label">Senha<input type="password" autoComplete={mode === 'login' ? 'current-password' : 'new-password'} required minLength={mode === 'register' ? 12 : undefined} value={password} onChange={event => setPassword(event.target.value)} /></label>
      {(error || notice) && <Notice warning>{error || notice}</Notice>}
      <button className="button button-primary login-button" disabled={busy}>{busy ? 'Aguarde…' : mode === 'login' ? 'Entrar' : 'Criar conta'}</button>
      <button type="button" className="text-button" onClick={() => { setMode(mode === 'login' ? 'register' : 'login'); setError(''); }}>{mode === 'login' ? 'Criar uma conta' : 'Já tenho conta'}</button>
    </form></section>
  </main>;
}

function RunTable({ runs, open }: { runs: RunListItem[]; open: (id: string) => void }) {
  return <div className="table-scroll"><table className="data-table"><thead><tr><th>Execução</th><th>Solicitada em</th><th>Finalizada em</th><th>Status</th><th>Mapeados</th><th>Em revisão</th><th>Descartados</th><th>E-mail</th><th>Ações</th></tr></thead>
    <tbody>{runs.map(run => <tr key={run.id}><td><strong className="code">{shortId(run.id)}</strong></td><td>{dateTime(run.requested_at)}</td><td>{dateTime(run.completed_at)}</td><td><Badge status={run.status} /></td><td>{count(run, 'mapeado')}</td><td>{count(run, 'revisao')}</td><td>{count(run, 'descartado')}</td><td>{emailLabel(run.email_status)}</td><td><button className="button button-small button-outline" onClick={() => open(run.id)}>Detalhes</button></td></tr>)}</tbody></table></div>;
}

function App() {
  const [userEmail, setUserEmail] = useState<string | null>(null);
  const [page, setPage] = useState<Page>('overview');
  const [runs, setRuns] = useState<RunListItem[]>([]);
  const [runOffset, setRunOffset] = useState(0);
  const [runDetail, setRunDetail] = useState<RunDetail | null>(null);
  const [microsoft, setMicrosoft] = useState<MicrosoftStatus>({ connected: false });
  const [items, setItems] = useState<RunItem[]>([]);
  const [filter, setFilter] = useState<Classification | ''>('');
  const [itemOffset, setItemOffset] = useState(0);
  const [detailTab, setDetailTab] = useState<'summary' | 'items' | 'files'>('summary');
  const [selectedItem, setSelectedItem] = useState<RunItem | null>(null);
  const [modal, setModal] = useState(false);
  const [notify, setNotify] = useState(false);
  const [pendingKey, setPendingKey] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [toast, setToast] = useState('');
  const [mobileNavOpen, setMobileNavOpen] = useState(false);

  useEffect(() => {
    setSessionExpiredHandler(() => { setUserEmail(null); setRuns([]); setRunDetail(null); setMicrosoft({ connected: false }); setError('Sua sessão expirou. Entre novamente.'); });
  }, []);
  const loadRuns = useCallback(async (offset: number) => {
    setLoading(true);
    try { setRuns(await listRuns(PAGE_SIZE, offset)); setError(''); }
    catch (reason) { setError(message(reason)); }
    finally { setLoading(false); }
  }, []);
  const loadMicrosoft = useCallback(async () => {
    try { setMicrosoft(await microsoftStatus()); setError(''); }
    catch (reason) { setError(message(reason)); }
  }, []);
  const loadDetail = useCallback(async (id: string) => {
    try { setRunDetail(await getRun(id)); setError(''); }
    catch (reason) { setError(message(reason)); }
  }, []);
  useEffect(() => { if (userEmail) { void loadRuns(runOffset); void loadMicrosoft(); } }, [userEmail, runOffset, loadRuns, loadMicrosoft]);
  useEffect(() => {
    if (!userEmail || page !== 'details' || !runDetail || !active(runDetail.status)) return;
    const timer = window.setInterval(() => { void loadDetail(runDetail.id); void loadRuns(runOffset); }, 5000);
    return () => window.clearInterval(timer);
  }, [userEmail, page, runDetail?.id, runDetail?.status, loadDetail, loadRuns, runOffset]);
  useEffect(() => {
    if (!userEmail || !runDetail || detailTab !== 'items') return;
    let cancelled = false;
    listItems(runDetail.id, filter, ITEM_SIZE, itemOffset).then(result => { if (!cancelled) { setItems(result); setError(''); } })
      .catch(reason => { if (!cancelled) setError(message(reason)); });
    return () => { cancelled = true; };
  }, [userEmail, runDetail?.id, runDetail?.status, detailTab, filter, itemOffset]);

  function navigate(next: Page) { if (next === 'overview' && runOffset) setRunOffset(0); setPage(next); setMobileNavOpen(false); setError(''); }
  function open(id: string) { setRunDetail(null); setFilter(''); setItemOffset(0); setDetailTab('summary'); setSelectedItem(null); navigate('details'); void loadDetail(id); }
  async function signOut() {
    try { await logout(); } catch { /* Local session is cleared in logout. */ }
    setUserEmail(null); setRuns([]); setRunDetail(null); setMicrosoft({ connected: false }); navigate('overview');
  }
  async function startRun() {
    if (busy) return;
    const key = pendingKey ?? crypto.randomUUID(); setPendingKey(key); setBusy(true); setError('');
    try {
      const run = await createRun(notify, key); setPendingKey(null); setModal(false); open(run.id);
      void loadRuns(0); setRunOffset(0); setToast('Coleta enviada para a fila.');
    } catch (reason) {
      setError(message(reason));
      if (reason instanceof ApiError && reason.status === 409) void loadMicrosoft();
    } finally { setBusy(false); }
  }
  async function connectMicrosoft() {
    const popup = window.open('', 'simetrio-microsoft', 'width=600,height=720');
    setBusy(true); setError('');
    try {
      const result = await microsoftConnect();
      if (popup) popup.location.href = result.authorization_url;
      else window.open(result.authorization_url, '_blank', 'noopener,noreferrer');
      setToast('Conclua a conexão na janela Microsoft e volte para atualizar o status.');
    } catch (reason) { popup?.close(); setError(message(reason)); }
    finally { setBusy(false); }
  }
  async function disconnectMicrosoft() {
    setBusy(true);
    try { await microsoftDisconnect(); await loadMicrosoft(); }
    catch (reason) { setError(message(reason)); }
    finally { setBusy(false); }
  }
  async function retry() {
    if (!runDetail) return; setBusy(true);
    try { await retryDelivery(runDetail.id); await loadDetail(runDetail.id); setToast('Entrega recolocada na fila.'); }
    catch (reason) { setError(message(reason)); }
    finally { setBusy(false); }
  }
  const latest = runs[0] ?? null;
  if (!userEmail) return <Login onSuccess={setUserEmail} notice={error} />;
  const newRunButton = <button className="button button-primary" disabled={!microsoft.connected} onClick={() => { setPendingKey(null); setModal(true); setError(''); }}>Nova coleta</button>;
  return <div className="app-shell">
    {mobileNavOpen && <button className="mobile-nav-scrim" aria-label="Fechar menu" onClick={() => setMobileNavOpen(false)} />}
    <aside className={`sidebar ${mobileNavOpen ? 'sidebar-open' : ''}`}><Brand /><p className="nav-caption">ACOMPANHAMENTO</p><nav className="primary-nav" aria-label="Navegação principal">
      <button className={`nav-item ${page === 'overview' ? 'active' : ''}`} onClick={() => navigate('overview')}>Visão geral</button>
      <button className={`nav-item ${page === 'executions' || page === 'details' ? 'active' : ''}`} onClick={() => navigate('executions')}>Execuções</button>
      <button className={`nav-item ${page === 'account' ? 'active' : ''}`} onClick={() => { navigate('account'); void loadMicrosoft(); }}>Conta Microsoft</button>
    </nav><div className="sidebar-bottom"><span className="demo-pill">{userEmail}</span><button className="nav-item logout-item" onClick={() => void signOut()}>Sair</button></div></aside>
    <div className="workspace"><header className="topbar"><button className="menu-toggle" aria-label="Abrir menu" onClick={() => setMobileNavOpen(true)}>☰</button><strong>{page === 'overview' ? 'Visão geral' : page === 'account' ? 'Conta Microsoft' : 'Execuções'}</strong><button className="account-summary" onClick={() => navigate('account')}><span className="account-avatar">M</span><span><strong>Conta Microsoft</strong><small>{microsoft.email ?? 'Não conectada'}</small></span></button></header>
      <main className="main-content">
        {error && <Notice warning>{error}</Notice>}{toast && <Notice>{toast}</Notice>}
        {!microsoft.connected && page !== 'account' && <Notice>Conecte sua conta Microsoft para iniciar coletas. <button className="text-button" onClick={() => navigate('account')}>Gerenciar conta</button></Notice>}
        {page === 'overview' && <><div className="page-header"><div><h1>Visão geral</h1><p>Acompanhe as coletas de imóveis em leilões judiciais.</p></div>{newRunButton}</div>
          <section className="overview-feature-grid"><article className="latest-card"><div className="latest-top"><span className="eyebrow">MAIS RECENTE</span><span className="feature-chip">{latest ? statusLabels[latest.status] : 'Sem execução'}</span></div><h2>Execução mais recente</h2>{latest ? <><p>{shortId(latest.id)} · {dateTime(latest.requested_at)}</p><button className="button button-light" onClick={() => open(latest.id)}>Ver detalhes</button></> : <p>A primeira coleta aparecerá aqui.</p>}</article>
            <article className="account-card panel"><div className="account-card-title"><span className="microsoft-mark">▦</span><div><h2>Conta Microsoft</h2><p>Conta vinculada à entrega</p></div></div><p>{microsoft.email ?? 'Nenhuma conta conectada.'}</p><button className="button button-outline" onClick={() => navigate('account')}>Gerenciar</button></article></section>
          <section className="section-block"><div className="section-heading"><h2>Indicadores da coleta</h2><span>{latest ? `Execução ${shortId(latest.id)}` : 'Nenhuma execução'}</span></div><div className="metrics-grid"><Metric label="Mapeados" value={count(latest, 'mapeado')} /><Metric label="Em revisão" value={count(latest, 'revisao')} /><Metric label="Descartados" value={count(latest, 'descartado')} /></div></section>
          <section className="panel table-panel"><div className="panel-heading"><h2>Execuções recentes</h2><button className="button button-outline" onClick={() => navigate('executions')}>Ver todas</button></div>{runs.length ? <RunTable runs={runs.slice(0, 3)} open={open} /> : <p className="empty-state">{loading ? 'Carregando…' : 'Nenhuma execução registrada.'}</p>}</section></>}
        {page === 'executions' && <><div className="page-header"><div><h1>Execuções</h1><p>Consulte o histórico das coletas.</p></div><div className="header-actions"><button className="button button-outline" disabled={loading} onClick={() => void loadRuns(runOffset)}>Atualizar</button>{newRunButton}</div></div><section className="panel table-panel history-panel"><div className="panel-heading"><h2>Histórico de execuções</h2></div>{runs.length ? <RunTable runs={runs} open={open} /> : <p className="empty-state">{loading ? 'Carregando…' : 'Nenhuma execução nesta página.'}</p>}<div className="table-footer"><span>{runs.length} nesta página</span><div><button className="button button-outline" disabled={runOffset === 0} onClick={() => setRunOffset(Math.max(0, runOffset - PAGE_SIZE))}>Anterior</button><button className="button button-outline" disabled={runs.length < PAGE_SIZE} onClick={() => setRunOffset(runOffset + PAGE_SIZE)}>Próxima</button></div></div></section></>}
        {page === 'account' && <><div className="page-header"><div><h1>Conta Microsoft</h1><p>Conexão usada para arquivos e e-mail.</p></div></div><section className="account-page-card panel"><span className="microsoft-mark microsoft-large">▦</span><div><h2>{microsoft.connected ? microsoft.email : 'Conta não conectada'}</h2><p className="muted">{microsoft.connected ? `Conectada em ${dateTime(microsoft.connected_at)}` : 'Conecte uma conta antes de iniciar uma coleta.'}</p></div><div className="header-actions">{microsoft.connected ? <button className="button button-outline" disabled={busy} onClick={() => void disconnectMicrosoft()}>Desconectar</button> : <button className="button button-primary" disabled={busy} onClick={() => void connectMicrosoft()}>Conectar Microsoft</button>}<button className="button button-outline" onClick={() => void loadMicrosoft()}>Atualizar status</button></div></section></>}
        {page === 'details' && <><button className="back-link" onClick={() => navigate('executions')}>← Voltar para execuções</button><div className="page-header"><div><h1>Detalhes da execução</h1><p>{runDetail ? `Identificador ${runDetail.id}` : 'Carregando…'}</p></div>{runDetail && <Badge status={runDetail.status} />}</div>{runDetail && <><div className="tabs panel" role="tablist"><button role="tab" aria-selected={detailTab === 'summary'} className={`tab ${detailTab === 'summary' ? 'active' : ''}`} onClick={() => setDetailTab('summary')}>Resumo</button><button role="tab" aria-selected={detailTab === 'items'} className={`tab ${detailTab === 'items' ? 'active' : ''}`} onClick={() => setDetailTab('items')}>Imóveis</button><button role="tab" aria-selected={detailTab === 'files'} className={`tab ${detailTab === 'files' ? 'active' : ''}`} onClick={() => setDetailTab('files')}>Arquivos e entrega</button></div>
          {detailTab === 'summary' && <div className="detail-content"><section className="panel detail-meta"><div><span>Solicitada em</span><strong>{dateTime(runDetail.requested_at)}</strong></div><div><span>Iniciada em</span><strong>{dateTime(runDetail.started_at)}</strong></div><div><span>Finalizada em</span><strong>{dateTime(runDetail.completed_at)}</strong></div><div><span>E-mail</span><strong>{emailLabel(runDetail.email_status)}</strong></div></section><div className="metrics-grid"><Metric label="Mapeados" value={count(runDetail, 'mapeado')} /><Metric label="Em revisão" value={count(runDetail, 'revisao')} /><Metric label="Descartados" value={count(runDetail, 'descartado')} /></div><section className="panel detail-meta"><div><span>Etapa atual</span><strong>{statusLabels[runDetail.status]}</strong></div><div><span>Pipeline</span><strong>{runDetail.summary.pipeline ?? 'Aguardando resultado'}</strong></div></section>{runDetail.error && <Notice warning>{runDetail.error}</Notice>}</div>}
          {detailTab === 'items' && <div className="detail-content"><div className="filter-row">{(['', 'mapeado', 'revisao', 'descartado'] as const).map(value => <button key={value} className={`filter-chip ${filter === value ? 'active' : ''}`} onClick={() => { setFilter(value); setItemOffset(0); setSelectedItem(null); }}>{value ? classificationLabels[value] : 'Todos'}</button>)}</div><section className="panel table-panel"><div className="panel-heading"><h2>Imóveis da execução</h2></div>{items.length ? <div className="table-scroll"><table className="data-table property-table"><thead><tr><th>Título</th><th>Cidade</th><th>Fonte</th><th>CNJ</th><th>Data da última praça</th><th>Mínimo da última praça</th><th>Status</th><th>Ações</th></tr></thead><tbody>{items.map(item => <tr key={item.id}><td>{item.title}</td><td>{item.city || '—'}</td><td>{item.source}</td><td>{item.cnj || '—'}</td><td>{item.last_stage_date || '—'}</td><td>{item.last_stage_minimum || '—'}</td><td><Badge status={item.classification} /></td><td><button className="button button-small button-outline" onClick={() => setSelectedItem(item)}>Ver informações</button></td></tr>)}</tbody></table></div> : <p className="empty-state">Nenhum imóvel nesta seleção.</p>}<div className="table-footer"><span>{items.length} nesta página</span><div><button className="button button-outline" disabled={itemOffset === 0} onClick={() => setItemOffset(Math.max(0, itemOffset - ITEM_SIZE))}>Anterior</button><button className="button button-outline" disabled={items.length < ITEM_SIZE} onClick={() => setItemOffset(itemOffset + ITEM_SIZE)}>Próxima</button></div></div></section>{selectedItem && <section className="panel property-preview"><div><h3>{selectedItem.title}</h3><p>{selectedItem.object || selectedItem.reason || 'Sem descrição adicional.'}</p><p>Processo: {selectedItem.cnj || '—'} · Lote: {selectedItem.lot_code || '—'}</p><p>{selectedItem.reason}</p>{selectedItem.listing_url && <a href={selectedItem.listing_url} target="_blank" rel="noopener noreferrer">Abrir anúncio</a>}</div><Badge status={selectedItem.classification} /></section>}</div>}
          {detailTab === 'files' && <div className="detail-content"><div className="section-heading files-heading"><div><h2>Arquivos da coleta</h2><p>Arquivos disponíveis na conta Microsoft conectada.</p></div>{runDetail.onedrive_folder_url && <a className="button button-outline" href={runDetail.onedrive_folder_url} target="_blank" rel="noopener noreferrer">Abrir pasta</a>}</div><div className="file-grid">{runDetail.artifacts.map(artifact => <article className="panel file-card" key={artifact.kind}><span className="format-tag">{artifact.kind === 'excel' ? 'XLSX' : 'PDF'}</span><h3>{artifact.file_name}</h3><p>{Math.round(artifact.size_bytes / 1024)} KB</p><a className="button button-outline" href={artifact.web_url} target="_blank" rel="noopener noreferrer">Abrir arquivo</a></article>)}</div>{!runDetail.artifacts.length && <Notice>Os arquivos ainda não estão disponíveis.</Notice>}<section className="panel delivery-card"><div><h2>Entrega por e-mail</h2><p>{emailLabel(runDetail.email_status)}</p>{Object.entries(runDetail.summary.deliveries ?? {}).map(([recipient, status]) => <p key={recipient}>{recipient}: {status === 'accepted' ? 'Aceito pelo Microsoft Graph' : 'Falhou'}</p>)}{runDetail.error && <p>{runDetail.error}</p>}</div>{(runDetail.status === 'partial' || runDetail.status === 'failed') && <button className="button button-outline" disabled={busy} onClick={() => void retry()}>Tentar entrega novamente</button>}</section></div>}
        </>}</>}
      </main></div>
    {modal && <div className="modal-backdrop" onMouseDown={event => { if (event.target === event.currentTarget && !busy) setModal(false); }}><section className="modal panel" role="dialog" aria-modal="true" aria-labelledby="modal-title"><div className="modal-top"><h2 id="modal-title">Nova coleta</h2><button className="icon-button" aria-label="Fechar" disabled={busy} onClick={() => setModal(false)}>×</button></div><p>A coleta será executada pelo servidor e os arquivos serão enviados ao OneDrive conectado.</p><label className="check-label"><input type="checkbox" checked={notify} onChange={event => setNotify(event.target.checked)} /> Receber notificação por e-mail</label>{error && <Notice warning>{error}</Notice>}<div className="modal-actions"><button className="button button-outline" disabled={busy} onClick={() => setModal(false)}>Cancelar</button><button className="button button-primary" disabled={busy} onClick={() => void startRun()}>{busy ? 'Enviando…' : 'Iniciar coleta'}</button></div></section></div>}
  </div>;
}
export default App;
