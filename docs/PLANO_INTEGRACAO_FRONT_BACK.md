# Plano de integração do painel Simetrio com a API

Atualizado em 15/12/2026. Baseado no código local de `simetrio-front-teste` e `simetrio-teste-tecnico`. Este documento planeja a integração; não afirma que serviços externos ou credenciais já foram validados.

## Implementação em 15/12/2026

O frontend agora usa os endpoints de autenticação, Microsoft, execuções, itens e entrega descritos abaixo. A compilação de produção passou. O backend não estava ativo em `127.0.0.1:8000` durante a verificação; portanto, o fluxo com banco, Microsoft Graph e coleta real permanece sem validação ponta a ponta. Os tokens do navegador ficam em memória e a página exige novo login após recarga. O callback OAuth abre em janela separada; a tela oferece atualização manual do estado da conexão.

## 1. Estado encontrado

- O frontend React/Vite/TypeScript usa apenas `getDemoExecutions()` e `createDemoExecution()` em `src/services/executionService.ts`. Login, atualização, coleta, Microsoft, imóveis e arquivos são demonstrações em memória. `VITE_API_BASE_URL` existe, mas não é consumida.
- O backend FastAPI já possui autenticação JWT com refresh rotativo, MySQL/Alembic, Redis/Celery, execução assíncrona, histórico, itens, OAuth Microsoft e entrega via OneDrive/e-mail. A API usa o prefixo `/api/v1` e expõe `/docs`, `/health/live` e `/health/ready`.
- `POST /api/v1/runs` **exige conexão Microsoft** e cabeçalho `Idempotency-Key`. Retorna 202 e a execução precisa ser consultada depois. A configuração da coleta vem de `pipeline.json`, não do navegador.
- O backend já permite `http://localhost:5173` em `API_CORS_ORIGINS`. O endereço exato usado no Vite deve coincidir com a origem permitida.
- O backend tem alterações locais não commitadas. Revalidar o contrato após incorporá-las; este plano não modifica essas alterações.

## 2. Contrato de integração por tela

| Tela/ação | Requisição | Dados e comportamento no frontend |
|---|---|---|
| Login | `POST /api/v1/auth/login` com `{email,password}` | Guardar `access_token`, `refresh_token`, `expires_at`; substituir o acesso livre. Cadastro usa `/auth/register` apenas se habilitado. |
| Sessão | `POST /api/v1/auth/refresh` com `{refresh_token}`; `POST /api/v1/auth/logout` com bearer e refresh | Renovar uma vez quando o access token expirar; no logout revogar refresh e limpar sessão local. Tratar 401 como sessão expirada. |
| Conta Microsoft | `GET /api/v1/microsoft/status`, `GET /connect`, `DELETE /disconnect` | Exibir `connected`, `email`, `connected_at`; ao conectar, abrir `authorization_url`, concluir o OAuth e consultar `/status` novamente. |
| Visão geral/histórico | `GET /api/v1/runs?limit=25&offset=0` | Usar `id`, `status`, `requested_at`, `completed_at`, `summary.itens`, `email_status`. Implementar atualização real e páginas. |
| Nova coleta | `POST /api/v1/runs` com `{notify_email}` e `Idempotency-Key` | Gerar UUID por intenção do usuário e reutilizá-lo em retries da mesma tentativa; bloquear duplo clique; abrir o detalhe retornado. Tratar 409 de conta desconectada ou execução ativa e 503 de fila. |
| Detalhe | `GET /api/v1/runs/{id}` | Mostrar `status`, `started_at`, `completed_at`, `summary`, `error`, `email_status`, `onedrive_folder_url`, `artifacts`. Consultar periodicamente enquanto `queued`, `collecting`, `analyzing` ou `uploading`. |
| Imóveis | `GET /api/v1/runs/{id}/items?classification=...&limit=100&offset=0` | Filtros da API: `mapeado`, `revisao`, `descartado`; implementar paginação e preservar valores ausentes sem inventar dados. |
| Arquivos/entrega | Links `artifacts[].web_url`, `onedrive_folder_url`; `POST /api/v1/runs/{id}/retry-delivery` | Abrir links privados do OneDrive; mostrar `email_status` e `summary.deliveries`; habilitar retry só em estado recuperável, tratando 409/503. Não há endpoint de download local. |

### Mapeamentos e lacunas de contrato

- Status reais da execução: `queued`, `collecting`, `analyzing`, `uploading`, `completed`, `partial`, `failed`. Traduzir no frontend; não deduzir que toda etapa está concluída. A API só oferece status agregado, não uma linha do tempo persistida por etapa.
- Contadores reais: `summary.itens.mapeado`, `.revisao`, `.descartado`. Antes da importação, `summary` pode ser `{}`; mostrar zero ou estado "Ainda processando" conforme a tela.
- O frontend usa `code` como `SIM-2026-041`, mas a API só fornece UUID. Usar um identificador curto derivado do UUID, claramente rotulado, ou adicionar um código estável no backend se o código de negócio for requisito.
- A listagem não fornece `started_at`, `notify_email` ou total de registros. Buscar detalhes ao abrir a execução; para a tabela, exibir apenas o que existe. Se esses campos e a contagem total forem necessários na lista, ampliar o endpoint e documentar/testar o contrato antes de ligar a UI.
- O modelo de imóvel atual espera `lastBid` e `minimumBid`. A API fornece `last_stage_date` e `last_stage_minimum`; **lance atual não é fornecido**. `last_stage_minimum` é string no banco/JSON: validar e normalizar antes de formatar como moeda. Renomear colunas para data/mínimo da última praça e não preencher lance com outro valor. `cnj` pode se repetir para imóveis distintos.
- Os tipos reais de artefato são `excel`, `pdf_mapeados` e `pdf_revisao`; renderizar pelos dados de `artifacts`, inclusive quando algum PDF faltar.
- O status de e-mail `sent` significa aceitação pelo Graph, não confirmação de recebimento. `summary.deliveries` guarda `accepted`/`failed` por destinatário. A API não retorna a preferência `notify_email` da execução, apenas o resultado de entrega.
- O callback Microsoft retorna JSON no domínio da API e sugere fechar a janela. A UI pode abrir popup e observar `/status` até conectar, ou o backend pode ganhar redirecionamento controlado para a origem do frontend. Definir e testar uma dessas opções antes de fechar o fluxo OAuth.
- Datas da API são strings ISO de datetimes sem offset explícito; `utcnow()` as grava em UTC sem informação de fuso. Explicitar UTC no contrato e serializar com offset ou `Z`; só então formatar em `America/Sao_Paulo` no cliente para evitar hora incorreta.

## 3. Configuração e chaves

| Recurso | Configuração | Necessidade |
|---|---|---|
| Navegador | `VITE_API_BASE_URL=http://localhost:8000` | URL pública da API apenas; nenhuma chave privada com prefixo `VITE_`. |
| API e infraestrutura | `DATABASE_URL`, `MYSQL_*`, `REDIS_URL`, `JWT_SECRET_KEY`, `TOKEN_ENCRYPTION_KEY`, `API_CORS_ORIGINS` | Obrigatórios para sessão, persistência, fila e OAuth. `LOG_PSEUDONYM_KEY` é recomendado para logs. O script `scripts/gerar_segredos_api.py` preenche segredos locais no `.env` sem imprimi-los. |
| Microsoft Graph | `MICROSOFT_CLIENT_ID`, `MICROSOFT_CLIENT_SECRET`, `MICROSOFT_REDIRECT_URI`, `MICROSOFT_AUTHORITY`, `MICROSOFT_GRAPH_SCOPES` | Necessários para conectar conta, iniciar coletas, subir arquivos e enviar e-mail. Registrar aplicativo Entra; configurar URI exata do callback e consentimento delegado para `openid profile offline_access User.Read Files.ReadWrite Mail.Send`. Política do tenant pode exigir aprovação administrativa. |
| IA documental | `GEMINI_API_KEY`, `GEMINI_MODEL` e `pipeline.json` (`ia.habilitada`) | Condicionais à análise Gemini. Atualmente `ia.habilitada=false` e modelo vazio; falta validação de chamada real. Não bloquear o primeiro fluxo de integração da UI por isso, mas indicar análise pendente no resultado. |
| Fontes opcionais | `APIFY_API_TOKEN`, `GECKO_API_KEY`, `DATAJUD_API_KEY` | Apify está associado à fonte `mega_apify` habilitada em `pipeline.json`; validar token, teto e custo antes de coleta real. Gecko está desabilitado (`zuk_gecko=false`, máximo 0). DataJud não é acionado automaticamente pelo pipeline padrão. |
| Agenda diária | `SCHEDULED_OWNER_EMAIL` | E-mail do cadastro local de um usuário ativo que conectou Microsoft; necessário para a rotina automática, não para a coleta manual. |

Usar `.env.example` como lista de nomes. Valores efetivos em `.env`/gerenciador de segredos no backend; não copiá-los para documentação, frontend ou Git. A presença e validade das credenciais reais não foram verificadas nesta análise.

## 4. Sequência de execução

1. **Preparar ambiente e contrato:** fixar versão dos dois repositórios; instalar dependências; gerar segredos locais; subir MySQL/Redis por `compose.api.yml`; aplicar Alembic; iniciar API e worker; confirmar `/health/ready` e `/docs`. Definir a convenção das datas e dos campos ausentes listados acima.
2. **Sessão e cliente HTTP:** implementar serviço HTTP tipado com `VITE_API_BASE_URL`, bearer, tratamento central de erros e refresh rotativo sem requisições de refresh simultâneas. Escolher armazenamento da sessão: para produção, avaliar cookie HttpOnly/SameSite no backend ou, se mantiver tokens no cliente, preferir memória e explicitar que recarga exige novo login. Substituir tela de demonstração por login real; cadastro só se autorizado.
3. **Microsoft:** registrar app Entra e testar consentimento com uma conta de desenvolvimento; implementar status, conectar, retorno do callback e desconectar. Desabilitar "Nova coleta" enquanto desconectado e apresentar ação para conectar.
4. **Execuções:** trocar `executionService.ts` por chamadas reais, adaptar modelos, lista, detalhe, filtros e paginação. Implementar polling com cancelamento ao sair da tela e intervalo moderado, além de botão de atualização. Mostrar erros, estados vazios e status parciais.
5. **Criar e entregar:** conectar modal ao POST com idempotência; exibir execução enfileirada; usar links dos artefatos e pasta; mostrar entrega por destinatário e habilitar retry quando cabível. Evitar afirmar que PDF/planilha existe até a API informar o artefato.
6. **Validação ponta a ponta:** login → Microsoft → criar coleta → acompanhar status → conferir itens e contadores → abrir XLSX/PDF no OneDrive → verificar e-mail → testar falha/retry/logout. Testar 401, 409, 422, 503, CORS, refresh expirado, dupla submissão e execução parcial. Validar com conta/tenant real antes de considerar entrega externa pronta.
7. **Produção e agenda:** definir HTTPS e origens CORS, secret manager, backups/retenção de banco e artefatos, observabilidade, worker/Beat como serviços gerenciados. Iniciar apenas um Beat; a agenda é de segunda a sexta às 07h30 `America/Sao_Paulo`. Fazer piloto controlado antes de habilitar o processamento recorrente.

## 5. Critério de pronto

Uma conta autorizada consegue entrar, conectar Microsoft, iniciar uma coleta única mesmo após repetição da requisição, acompanhar o estado real, consultar todas as páginas de imóveis, acessar apenas seus artefatos e entender falhas/parcialidade. Uma sessão expirada não mostra dados de outro usuário, e a tela nunca representa dados demonstrativos como resultados reais.
