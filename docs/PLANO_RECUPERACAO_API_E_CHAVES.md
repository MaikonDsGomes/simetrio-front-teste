# Plano para disponibilizar a API local e configurar credenciais

Diagnóstico feito em 15/12/2026 nos dois repositórios locais. Nenhum valor do `.env` do backend foi lido ou copiado; portanto, a presença e a validade das chaves reais continuam **não verificadas**.

**Execução posterior:** a API agora responde `alive` e `ready` em `127.0.0.1:8000`. O MySQL do projeto foi iniciado no Docker em `127.0.0.1:3307`, o Redis em `127.0.0.1:6379`, e o worker respondeu `pong`. O frontend responde em `http://localhost:5173`. Consulte [a configuração operacional](../../simetrio-teste-tecnico/docs/EXECUCAO_LOCAL_DOCKER.md) para reiniciar os serviços.

## Diagnóstico da recusa em `127.0.0.1:8000`

- A consulta a `/health/ready` recebeu **conexão recusada**. Não apareceu processo escutando na porta 8000 nem processo Python/Uvicorn ativo no levantamento local.
- O comando `docker compose ... ps` falhou porque o pipe `dockerDesktopLinuxEngine` não existe. Isso indica que o motor Linux do Docker Desktop não estava disponível naquele momento; MySQL/Redis do Compose não puderam ser confirmados como ativos.
- `scripts/iniciar_api.ps1` já inicia Uvicorn com `--host 127.0.0.1 --port 8000`. O `.env.local` do frontend aponta para `http://127.0.0.1:8000`. Assim, **não há evidência de IP errado**. Trocar para `0.0.0.0` não corrige a ausência do processo e ampliaria a exposição de rede.
- O ambiente virtual e os pacotes Uvicorn, FastAPI, Celery, SQLAlchemy e Alembic existem. O `.env` do backend existe, mas seu conteúdo não foi inspecionado.
- Essa falha ocorre **antes** de CORS ou de qualquer endpoint de negócio. Nenhuma chave de API externa, por si só, resolve uma conexão TCP recusada.

## Implementação em ordem

1. **Disponibilizar o Docker Desktop com motor Linux.** Confirmar `docker info` e `docker compose --env-file .env -f compose.api.yml ps` sem erro de pipe. Se o Docker não for a opção desejada, apontar `DATABASE_URL` e `REDIS_URL` para instâncias MySQL/Redis acessíveis e testar ambas.
2. **Validar configuração sem exibir segredos.** Conferir no backend que `JWT_SECRET_KEY` tem ao menos 32 bytes, `DATABASE_URL` corresponde ao MySQL e `REDIS_URL` ao Redis. Se estiverem vazios ou com `CHANGE_ME`, usar `scripts/gerar_segredos_api.py`, que preenche valores locais sem imprimi-los. Preservar `TOKEN_ENCRYPTION_KEY` existente: trocá-la invalida conexões Microsoft já salvas.
3. **Subir banco e fila.** Na raiz de `simetrio-teste-tecnico`, executar `docker compose --env-file .env -f compose.api.yml up -d`. Confirmar serviços saudáveis com `docker compose --env-file .env -f compose.api.yml ps`. Verificar portas 3306 e 6379. Evitar iniciar o worker até conferir se há tarefas antigas na fila, pois ele pode processá-las.
4. **Aplicar migração.** Executar `.\.venv\Scripts\alembic.exe upgrade head` somente após confirmar que `DATABASE_URL` aponta para o banco local pretendido. A migração altera a estrutura desse banco.
5. **Iniciar a API em terminal separado.** Executar `powershell -File scripts/iniciar_api.ps1` e manter o processo aberto. Se ele sair, usar o erro desse terminal para corrigir a causa: `JWT_SECRET_KEY`, `DATABASE_URL`, importação Python ou porta ocupada. Confirmar um listener em `127.0.0.1:8000` com `Get-NetTCPConnection -LocalPort 8000`.
6. **Validar em camadas.** `http://127.0.0.1:8000/health/live` deve devolver `alive`; `/health/ready` deve devolver `ready`. Se `/live` funciona e `/ready` devolve 503, verificar MySQL, Redis e a tabela `users`/Alembic. Se ambas funcionam mas o navegador falha, conferir `VITE_API_BASE_URL` e a origem exata do Vite em `API_CORS_ORIGINS` (`http://localhost:5173` por padrão). Reiniciar o Vite após mudar `.env.local`.
7. **Ativar operações reais.** Depois de confirmar login e conexão Microsoft, iniciar `scripts/iniciar_worker.ps1` em outro terminal. Validar uma coleta controlada e seus artefatos. Iniciar `scripts/iniciar_agendador.ps1` apenas quando a rotina diária estiver desejada, com um único Beat e `SCHEDULED_OWNER_EMAIL` definido.

### Comandos de verificação

```powershell
# Na raiz de simetrio-teste-tecnico
docker info
docker compose --env-file .env -f compose.api.yml ps
Get-NetTCPConnection -LocalPort 8000 -ErrorAction SilentlyContinue
Invoke-RestMethod http://127.0.0.1:8000/health/live
Invoke-RestMethod http://127.0.0.1:8000/health/ready
```

Uma recusa de conexão significa ausência de listener. Resposta HTTP 503 significa que a API respondeu, mas uma configuração ou dependência não está pronta. Erro de CORS aparece no navegador após o servidor responder; investigar CORS somente nessa etapa.

## Quais chaves e variáveis atualizar

| Prioridade | Variáveis no **backend** | Para que servem | Situação conhecida |
|---|---|---|---|
| Para a API iniciar | `JWT_SECRET_KEY`, `DATABASE_URL` | Assinatura JWT e configuração do banco. `JWT_SECRET_KEY` deve ter ao menos 32 bytes. | Valores reais não verificados. |
| Para banco/filas | `MYSQL_DATABASE`, `MYSQL_USER`, `MYSQL_PASSWORD`, `MYSQL_ROOT_PASSWORD`, `REDIS_URL` | Compose MySQL/Redis e conexão da aplicação. `DATABASE_URL` deve usar as credenciais corretas do MySQL. | Valores reais não verificados; motor Docker indisponível na inspeção. |
| Para conectar Microsoft e solicitar coletas | `TOKEN_ENCRYPTION_KEY`, `MICROSOFT_CLIENT_ID`, `MICROSOFT_CLIENT_SECRET` | Cifrar cache OAuth e autenticar aplicativo Entra. | Valores reais não verificados. São as **credenciais externas prioritárias** após a API estar pronta. |
| Configuração Microsoft associada | `MICROSOFT_REDIRECT_URI`, `MICROSOFT_AUTHORITY`, `MICROSOFT_GRAPH_SCOPES` | Callback e consentimentos. O redirect registrado no Entra deve coincidir exatamente com a URL configurada; escopos previstos: `openid profile offline_access User.Read Files.ReadWrite Mail.Send`. | Conferir o tipo de conta/tenant e consentimento no registro Entra. |
| Fonte ativa no pipeline | `APIFY_API_TOKEN` | `mega_apify` consta nas fontes habilitadas em `pipeline.json`; verificar token e orçamento antes da coleta. | Valor real não verificado. |
| Análise documental futura | `GEMINI_API_KEY`, `GEMINI_MODEL` | Gemini. | `ia.habilitada=false` e modelo vazio em `pipeline.json`; não são necessários para fazer a API escutar na porta 8000. |
| Fonte desativada/opcional | `GECKO_API_KEY` | Zuk via GeckoAPI. | `zuk_gecko=false` e limite 0. |
| Fonte opcional | `DATAJUD_API_KEY` | Consultas DataJud. | Não acionada automaticamente no pipeline padrão. |
| Agenda diária | `SCHEDULED_OWNER_EMAIL` | Usuário local ativo com conta Microsoft conectada que será dono da execução agendada. | Necessária só ao ativar o agendador. |
| Logs | `LOG_PSEUDONYM_KEY` | Pseudonimização operacional. | Recomendada; o gerador local pode criá-la. |

No **frontend**, configurar somente `VITE_API_BASE_URL=http://127.0.0.1:8000`. Ela é URL, não chave secreta. Não colocar nenhum `*_KEY`, `*_TOKEN`, segredo Microsoft, senha de banco ou chave JWT em variáveis `VITE_`.

## Critério de conclusão

API ouvindo em `127.0.0.1:8000`; `/health/live` e `/health/ready` respondendo 200; login real pelo frontend; conta Microsoft conectada; uma coleta de teste acompanhada até estado final, com itens e links de artefatos conferidos. A coleta e o OAuth dependem da validade das credenciais externas, que não pode ser inferida apenas pela presença de nomes no `.env`.
