#!/usr/bin/env bash
# Nexus Control - instalador para Linux/macOS
#
# Uso (a partir do clone do repositorio):
#   git clone https://github.com/danieldoalto/nexus-frontend.git
#   cd nexus-frontend
#   ./install.sh
#
# Tambem funciona no formato "pacote": com nexus_control.zip nesta pasta e sem
# a pasta nexus-control-app/ (o script extrai o zip e instala).

set -euo pipefail

RED='\033[0;31m'; GREEN='\033[0;32m'; YELLOW='\033[1;33m'; CYAN='\033[0;36m'; NC='\033[0m'

echo -e "${CYAN}==========================================${NC}"
echo -e "${CYAN}    NEXUS CONTROL - INSTALLER (LINUX)     ${NC}"
echo -e "${CYAN}==========================================${NC}"

SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
APP_DIR="${SCRIPT_DIR}/nexus-control-app"

# 1. Pre-requisitos
echo -e "${YELLOW}[1/4] Verificando pre-requisitos...${NC}"
if ! command -v node >/dev/null 2>&1 || ! command -v npm >/dev/null 2>&1; then
    echo -e "${RED}ERRO: Node.js e/ou npm nao encontrados.${NC}"
    echo -e "${YELLOW}Instale Node.js 18+ (https://nodejs.org) e rode novamente.${NC}"
    exit 1
fi

NODE_MAJOR="$(node -p 'process.versions.node.split(".")[0]')"
if [ "${NODE_MAJOR}" -lt 18 ]; then
    echo -e "${RED}ERRO: Node.js $(node -v) e antigo; e necessario 18 ou superior.${NC}"
    exit 1
fi
echo -e "${GREEN}Node.js $(node -v) | npm $(npm -v)${NC}"

# 2. Codigo da aplicacao (clone do repo ou zip do pacote)
echo -e "${YELLOW}[2/4] Localizando o codigo da aplicacao...${NC}"
if [ -f "${APP_DIR}/package.json" ]; then
    echo -e "${GREEN}Usando o codigo do repositorio em ${APP_DIR}${NC}"
elif [ -f "${SCRIPT_DIR}/nexus_control.zip" ]; then
    echo -e "${YELLOW}nexus-control-app/ ausente; extraindo nexus_control.zip...${NC}"
    if ! command -v unzip >/dev/null 2>&1; then
        echo -e "${RED}ERRO: 'unzip' nao instalado (ex.: sudo apt install unzip).${NC}"
        exit 1
    fi
    rm -rf "${APP_DIR}"
    mkdir -p "${APP_DIR}"
    unzip -q "${SCRIPT_DIR}/nexus_control.zip" -d "${APP_DIR}"
else
    echo -e "${RED}ERRO: nao encontrei ${APP_DIR}/package.json nem ${SCRIPT_DIR}/nexus_control.zip.${NC}"
    echo -e "${YELLOW}Clone o repositorio e rode este script a partir da raiz do projeto.${NC}"
    exit 1
fi

cd "${APP_DIR}"

# 3. Configuracao
echo -e "${YELLOW}[3/4] Configurando .env...${NC}"
if [ -f ".env" ]; then
    echo -e "${YELLOW}.env ja existe; mantendo o atual.${NC}"
elif [ -f ".env.example" ]; then
    cp .env.example .env
    echo -e "${GREEN}.env criado a partir de .env.example — troque ADMIN_USERNAME/ADMIN_PASSWORD.${NC}"
else
    echo -e "${YELLOW}Aviso: .env.example nao encontrado.${NC}"
fi

if [ ! -f "devices.json" ] && [ -f "devices.json.example" ]; then
    cp devices.json.example devices.json
    echo -e "${GREEN}devices.json criado a partir do exemplo (adicione seus dispositivos no painel).${NC}"
fi

# 4. Dependencias + build
echo -e "${YELLOW}[4/4] Instalando dependencias e compilando...${NC}"
npm install
npm run build

echo -e "\n${GREEN}==========================================${NC}"
echo -e "${GREEN}   INSTALACAO CONCLUIDA COM SUCESSO!      ${NC}"
echo -e "${GREEN}==========================================${NC}"
echo -e "${YELLOW}Para rodar:${NC}"
echo -e "${CYAN}  cd ${APP_DIR}${NC}"
echo -e "${CYAN}  npm start        # producao (build)${NC}"
echo -e "${CYAN}  npm run dev      # desenvolvimento (hot reload)${NC}"
echo -e "${CYAN}  Acesse: http://localhost:3005${NC}"
echo -e "${YELLOW}Antes de usar: edite ${APP_DIR}/.env (senha do admin) e ${APP_DIR}/devices.json (URL do backend).${NC}"
echo -e "${GREEN}==========================================${NC}"
