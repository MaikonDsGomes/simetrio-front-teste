# Simetrio Capital — painel de coletas

Protótipo responsivo para acompanhar coletas demonstrativas de imóveis em leilões judiciais. O projeto usa React, Vite e TypeScript, sem backend, autenticação ou conexão externa.

## Pré-requisitos

- Node.js 20.19 ou superior (ou 22.12 ou superior)
- npm (incluído com o Node.js)

## Instalação e execução

```bash
npm install
npm run dev
```

O Vite informará o endereço local da aplicação (normalmente `http://localhost:5173`). O botão **Entrar na demonstração** abre o painel sem solicitar credenciais. A opção **Sair** retorna à tela de login.

## Build de produção

```bash
npm run build
npm run preview
```

Os arquivos de produção são gerados em `dist/`.

## Telas incluídas

- Login de demonstração e saída do painel.
- Visão geral com indicadores e execuções recentes.
- Histórico de execuções e detalhes com abas de resumo, imóveis e arquivos/entrega.
- Modal para iniciar uma coleta local demonstrativa.
- Estado da conta Microsoft sem autenticação ou integração com OneDrive.

As ações e os registros são locais e demonstrativos. Iniciar uma coleta cria um registro na memória do navegador; não executa processamento real nem gera ou entrega arquivos.

## Estrutura

```text
src/
  models/        Tipos de execução e imóvel
  services/      Dados demonstrativos e configuração da URL base
  App.tsx        Telas, navegação e interações do protótipo
  main.tsx       Inicialização do React
  styles.css     Tema, componentes e regras responsivas
index.html
vite.config.ts
```

## Integração futura com uma API Python

O modelo de dados está separado da interface em `src/models/`, e a camada `src/services/` isola os dados demonstrativos da aplicação. Para preparar a URL da futura API, copie `.env.example` para `.env.local` e ajuste:

```dotenv
VITE_API_BASE_URL=http://localhost:8000
```

O Vite disponibiliza variáveis com prefixo `VITE_` no código do cliente; portanto, não coloque segredos nesse arquivo. A variável apenas registra a base URL neste protótipo: nenhum endpoint, contrato HTTP ou mecanismo de autenticação foi definido ou implementado. Ao integrar o backend, estabeleça o contrato da API separadamente e substitua os dados demonstrativos na camada de serviços.

Em desenvolvimento, configure o CORS no backend Python para permitir a origem do Vite (por padrão, `http://localhost:5173`). Em produção, permita somente as origens reais do frontend e restrinja os métodos e cabeçalhos necessários.
