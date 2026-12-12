<div align="center">
  <img width="1200" height="475" alt="Nexus Control Banner" src="https://ai.google.dev/static/site-assets/images/share-ais-513315318.png" />
</div>

# 🖥️ Nexus Control - Painel de Serviços Locais

**Nexus Control** é uma aplicação completa (Full-stack) para monitoramento, controle e edição de configurações de serviços locais em múltiplos dispositivos remotos. O sistema conta com uma interface moderna (SPA React + Tailwind) e um servidor gateway (Express) que atua como proxy reverso para os agentes de execução dos dispositivos.

---

## 🏗️ Arquitetura do Sistema

O sistema é dividido em duas partes fundamentais de execução local:

```mermaid
graph TD
    A[Frontend React - SPA] -- Requisições Autenticadas (apiFetch) --> B[Express Server (Porta 3005)]
    B -- CRUD Dispositivos --> C[(devices.json)]
    B -- Proxy reverso (/api/proxy/:deviceId/*) --> D[Agente do Dispositivo Remoto (Porta 8001)]
    D -- Executa Comandos (Start/Stop) --> E[Serviços do Sistema]
    D -- CRUD Arquivos de Configuração --> F[Arquivos do Serviço]
```

### 1. Frontend (React + Vite + Tailwind CSS)
*   **Abstração de Rede:** [api.ts](file:///d:/Projetos/Frontend%20servico-local/zip/src/utils/api.ts) - Provê o utilitário `apiFetch()` que gerencia cabeçalhos de autenticação e expiração de sessões.
*   **Componentes Principais:**
    *   [DeviceDashboard.tsx](file:///d:/Projetos/Frontend%20servico-local/zip/src/components/DeviceDashboard.tsx) - Painel principal que gerencia o registro e monitoramento dos dispositivos ativos.
    *   [ServiceDetailView.tsx](file:///d:/Projetos/Frontend%20servico-local/zip/src/components/ServiceDetailView.tsx) - Visualização de status do serviço, terminal integrado para saída de logs (`stdout`/`stderr`) e acionadores de comandos.
    *   [ServiceEditor.tsx](file:///d:/Projetos/Frontend%20servico-local/zip/src/components/ServiceEditor.tsx) - Editor de arquivos de configuração com sistema integrado de criação, edição e exclusão de arquivos usando modais animados.
    *   [Login.tsx](file:///d:/Projetos/Frontend%20servico-local/zip/src/components/Login.tsx) e [Sidebar.tsx](file:///d:/Projetos/Frontend%20servico-local/zip/src/components/Sidebar.tsx) - Interface de autenticação e layout de navegação.

### 2. Backend Gateway (Express.js)
*   **Código Principal:** [server.ts](file:///d:/Projetos/Frontend%20servico-local/zip/server.ts)
*   **Persistência:** Salva as informações dos dispositivos em [devices.json](file:///d:/Projetos/Frontend%20servico-local/zip/devices.json).
*   **Funcionalidades:** Autenticação por token simples de sessão, integração do servidor de desenvolvimento Vite (em ambiente de desenvolvimento) e proxy HTTP transparente com controle de segurança contra vazamento de IPs privados quando rodando na nuvem.

---

## 🔌 API e Integração de Endpoints

### Endpoints do Servidor Gateway (Porta 3005)
*   `POST /api/login` - Autenticação administrativa (`admin`/`admin` por padrão).
*   `GET /api/devices` - Lista todos os dispositivos registrados.
*   `POST /api/devices` - Registra um novo dispositivo remoto.
*   `DELETE /api/devices/:id` - Remove um dispositivo registrado.
*   `ALL /api/proxy/:deviceId/*` - Gateway de proxy reverso que redireciona a chamada para a API do Agente.

### Endpoints do Agente do Dispositivo (Forwarded via Proxy)
*   `GET /services` - Lista resumos dos serviços locais ativos.
*   `GET /services/:serviceId` - Detalha o status de execução de um serviço específico.
*   `POST /services/:serviceId/action` - Executa ações de controle (`start` | `stop` | `restart`).
*   `POST /services/:serviceId/scripts/:scriptId/run` - Dispara scripts personalizados no dispositivo.
*   `GET /service-folders/${serviceId}/files` - Lista os arquivos de configuração do serviço.
*   `POST /service-folders/${serviceId}/files` - Cria novos arquivos de configuração (corpo: `{ path, content }`).
*   `GET /service-folders/${serviceId}/files/content?path=...` - Obtém o conteúdo de texto de um arquivo.
*   `PUT /service-folders/${serviceId}/files/content` - Atualiza/salva o conteúdo de um arquivo existente.
*   `DELETE /service-folders/${serviceId}/files?path=...` - Exclui permanentemente um arquivo de configuração.

---

## 🚀 Como Executar Localmente

### Pré-requisitos
*   **Node.js** (versão 18 ou superior recomendado).

### Configuração e Execução
1.  **Instale as dependências:**
    ```bash
    npm install
    ```
2.  **Configuração de Variáveis de Ambiente:**
    *   Crie um arquivo `.env` baseado no [.env.example](file:///d:/Projetos/Frontend%20servico-local/zip/.env.example).
    *   *Nota: A variável `GEMINI_API_KEY` é opcional, herdada do exportador padrão do Google AI Studio. O app principal funciona sem ela.*
3.  **Execute o servidor de desenvolvimento:**
    ```bash
    npm run dev
    ```
4.  **Acesso:**
    Abra [http://localhost:3005](http://localhost:3005) no seu navegador para utilizar o Nexus Control.

---

## 📊 Grafo de Conhecimento (Graphify)

O projeto possui suporte à navegação semântica da sua estrutura utilizando o **Graphify**. 

*   O relatório detalhado está em [GRAPH_REPORT.md](file:///d:/Projetos/Frontend%20servico-local/zip/graphify-out/GRAPH_REPORT.md).
*   Você pode abrir a visualização 3D/física interativa dos componentes abrindo o arquivo [graph.html](file:///d:/Projetos/Frontend%20servico-local/zip/graphify-out/graph.html) no navegador ou visualizando a imagem estática [graph.svg](file:///d:/Projetos/Frontend%20servico-local/zip/graphify-out/graph.svg).
*   Para atualizar o mapa de dependências após alterações no código, execute:
    ```bash
    graphify update
    ```
