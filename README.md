# Nexus Frontend

Painel web para gerenciar e monitorar serviços Linux a partir de uma API REST.
Frontend em **React 19 + Vite + TypeScript**, servido por um **Express** pequeno
(`server.ts`) que também faz o proxy autenticado para a API do backend.

Este repositório é a base de instalação: código do app em `nexus-control-app/`,
scripts de instalação na raiz e configuração por `.env`.

- Backend (API REST + MCP): https://github.com/danieldoalto/nexus-backend

## Requisitos

- **Node.js 18+** (com `npm`)
- Um backend compatível rodando (por padrão `http://127.0.0.1:8001`)

## Instalação rápida

### Linux / macOS

```bash
git clone https://github.com/danieldoalto/nexus-frontend.git
cd nexus-frontend
./install.sh
```

### Windows (PowerShell)

```powershell
git clone https://github.com/danieldoalto/nexus-frontend.git
cd nexus-frontend
powershell -ExecutionPolicy Bypass -File .\install.ps1
```

O instalador: valida o Node, usa o código já clonado (ou extrai `nexus_control.zip`,
se você estiver usando o pacote), cria o `.env` a partir do `.env.example`,
roda `npm install` e `npm run build`.

## Instalação manual

```bash
cd nexus-control-app
cp .env.example .env      # Windows: copy .env.example .env
npm install
npm run build
```

## Configuração

### `.env` (em `nexus-control-app/`)

| Variável | Descrição |
|---|---|
| `PORT` | Porta do servidor web (padrão `3005`) |
| `NODE_ENV` | `development` ou `production` |
| `ALLOW_LOCAL_IP` | Permite acesso pela rede local (IP da máquina além de `localhost`) |
| `ADMIN_USERNAME` / `ADMIN_PASSWORD` | Credenciais de login do painel |
| `VITE_APP_TITLE` | Título exibido na aba do navegador |
| `ALLOWED_HOSTS` | Hosts aceitos pelo dev server (vite), separados por vírgula. Default `localhost,127.0.0.1` |

> **Troque `ADMIN_PASSWORD` antes de expor o painel na rede.** O valor de
> `.env.example` é apenas um exemplo. O `.env` não é versionado.

### `devices.json` (em `nexus-control-app/`)

Lista de backends que o painel pode gerenciar. Cada item: `id`, `name`, `url`
(base da API, ex.: `http://127.0.0.1:8001`).

É **configuração local de cada instalação** e não é versionado: o repositório
traz apenas `devices.json.example`. O instalador cria o `devices.json` a partir
dele; se não existir, o painel inicia com a lista vazia e você adiciona os
dispositivos pela interface (sidebar → adicionar dispositivo).

```bash
cp nexus-control-app/devices.json.example nexus-control-app/devices.json
```

## Como rodar

```bash
cd nexus-control-app
npm start        # produção (usa o build em dist/)
npm run dev      # desenvolvimento (hot reload via vite/tsx)
```

Acesse **http://localhost:3005** e faça login com as credenciais do `.env`.

Para subir/parar em segundo plano existe `manage-app.sh` (menu: start/stop/status/logs),
que usa a porta do `.env` e grava o PID em `.nexus-control-app.pid`.

## Estrutura

```
.
├── install.sh / install.ps1      # instaladores (Linux/macOS e Windows)
├── nexus-control-app/            # aplicação
│   ├── server.ts                 # servidor Express + proxy /api/proxy
│   ├── src/                      # React (componentes, páginas, tipos)
│   ├── devices.json.example      # modelo da lista de backends (devices.json é local)
│   ├── manage-app.sh             # start/stop/status em background
│   ├── openapi.yaml              # contrato da API do backend
│   └── .env.example              # modelo de configuração
└── LICENSE
```

## Segurança

- O painel faz login local e guarda o token no `localStorage` do navegador.
- O proxy `/api/proxy/:deviceId/*` repassa requisições autenticadas ao backend
  configurado em `devices.json`; use HTTPS (reverse proxy) se for expor fora da LAN.

## Licença

MIT — veja [LICENSE](LICENSE).
