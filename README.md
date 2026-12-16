# Simetrio Capital — painel de coletas

## Baixar os projetos

No PowerShell, instale Git e execute os comandos abaixo. Para repositórios privados, use uma conta com acesso no GitHub.

```powershell
New-Item -ItemType Directory -Force C:\projetos | Out-Null
Set-Location C:\projetos
git clone https://github.com/MaikonDsGomes/simetrio-teste.git simetrio-teste-tecnico
git clone https://github.com/MaikonDsGomes/simetrio-front-teste.git simetrio-front-teste
```

O [manual completo de instalação](https://github.com/MaikonDsGomes/simetrio-teste/blob/main/docs/INSTALACAO_LOCAL.md) inclui o backend sem interface e a configuração do painel. Crie os arquivos `.env` localmente conforme o manual.

Frontend React, Vite e TypeScript integrado à API FastAPI do repositório `simetrio-teste-tecnico`.

## Executar localmente

1. Prepare o backend conforme [a execução local com Docker](../simetrio-teste-tecnico/docs/EXECUCAO_LOCAL_DOCKER.md): MySQL na porta 3307, Redis, migração Alembic, API e worker. Confirme `http://127.0.0.1:8000/health/ready`. Esse fluxo preserva o MySQL do Windows que já ocupa a porta 3306.
2. Registre o aplicativo Microsoft Entra e configure `MICROSOFT_CLIENT_ID`, `MICROSOFT_CLIENT_SECRET`, URI de callback e consentimentos no backend. A API exige uma conta Microsoft conectada para iniciar coletas.
3. No frontend, copie `.env.example` para `.env.local` e ajuste somente a URL pública:

   ```dotenv
   VITE_API_BASE_URL=http://localhost:8000
   ```

4. Execute `npm ci` e `npm run dev`. Abra o endereço exibido pelo Vite, normalmente `http://localhost:5173`. Essa origem deve constar em `API_CORS_ORIGINS` no backend.

O login usa conta local da API. O cadastro na tela depende de `API_PUBLIC_REGISTRATION=true`; em ambientes fechados, desabilite o cadastro público no backend e forneça contas previamente criadas. Os tokens ficam apenas na memória da aba. Recarregar a página exige novo login.

## Fluxos integrados

- Login, cadastro, refresh rotativo e logout.
- Estado, conexão OAuth e desconexão da conta Microsoft. O callback abre na janela Microsoft; depois de concluí-lo, use **Atualizar status** na tela da conta.
- Histórico paginado, detalhe e atualização periódica de execuções ativas.
- Nova coleta com `Idempotency-Key`, estado enfileirado e tratamento de erros da API.
- Imóveis com filtros e paginação; mínimo da última praça é apresentado como fornecido pela API.
- Links privados da pasta e dos artefatos no OneDrive, estado de e-mail e retomada de entrega em execuções parciais ou com falha.

O navegador recebe apenas `VITE_API_BASE_URL`. Chaves do Microsoft Graph, Gemini, Apify, banco e JWT pertencem ao `.env` ou secret manager do backend. Consulte [o plano de integração](docs/PLANO_INTEGRACAO_FRONT_BACK.md) para o mapa de contratos e as configurações pendentes.

## Build

```bash
npm run build
npm run preview
```
