# Nexus Control - instalador para Windows (PowerShell)
#
# Uso (a partir do clone do repositorio):
#   git clone https://github.com/danieldoalto/nexus-frontend.git
#   cd nexus-frontend
#   powershell -ExecutionPolicy Bypass -File .\install.ps1
#
# Tambem funciona no formato "pacote": com nexus_control.zip nesta pasta e sem
# a pasta nexus-control-app\ (o script extrai o zip e instala).

$ErrorActionPreference = "Stop"

Write-Host "==========================================" -ForegroundColor Cyan
Write-Host "   NEXUS CONTROL - INSTALLER (WINDOWS)    " -ForegroundColor Cyan
Write-Host "==========================================" -ForegroundColor Cyan

$scriptDir = $PSScriptRoot
$appDir = Join-Path $scriptDir "nexus-control-app"

# 1. Pre-requisitos
Write-Host "[1/4] Verificando pre-requisitos..." -ForegroundColor Yellow
try {
    $nodeVer = (node -v).Trim()
    $npmVer = (npm -v).Trim()
} catch {
    Write-Host "ERRO: Node.js nao instalado ou fora do PATH." -ForegroundColor Red
    Write-Host "Baixe em https://nodejs.org (versao 18+) e rode novamente." -ForegroundColor Yellow
    Exit 1
}
$nodeMajor = [int]($nodeVer.TrimStart('v').Split('.')[0])
if ($nodeMajor -lt 18) {
    Write-Host "ERRO: Node.js $nodeVer e antigo; e necessario 18 ou superior." -ForegroundColor Red
    Exit 1
}
Write-Host "Node.js $nodeVer | npm $npmVer" -ForegroundColor Green

# 2. Codigo da aplicacao (clone do repo ou zip do pacote)
Write-Host "[2/4] Localizando o codigo da aplicacao..." -ForegroundColor Yellow
if (Test-Path (Join-Path $appDir "package.json")) {
    Write-Host "Usando o codigo do repositorio em $appDir" -ForegroundColor Green
} elseif (Test-Path (Join-Path $scriptDir "nexus_control.zip")) {
    Write-Host "nexus-control-app\ ausente; extraindo nexus_control.zip..." -ForegroundColor Yellow
    if (Test-Path $appDir) { Remove-Item $appDir -Recurse -Force }
    New-Item -ItemType Directory -Path $appDir -Force | Out-Null
    Expand-Archive -Path (Join-Path $scriptDir "nexus_control.zip") -DestinationPath $appDir -Force
} else {
    Write-Host "ERRO: nao encontrei nexus-control-app\package.json nem nexus_control.zip." -ForegroundColor Red
    Write-Host "Clone o repositorio e rode este script a partir da raiz do projeto." -ForegroundColor Yellow
    Exit 1
}

Push-Location $appDir

# 3. Configuracao
Write-Host "[3/4] Configurando .env..." -ForegroundColor Yellow
if (Test-Path ".env") {
    Write-Host ".env ja existe; mantendo o atual." -ForegroundColor DarkYellow
} elseif (Test-Path ".env.example") {
    Copy-Item ".env.example" ".env"
    Write-Host ".env criado a partir de .env.example - troque ADMIN_USERNAME/ADMIN_PASSWORD." -ForegroundColor Green
} else {
    Write-Host "Aviso: .env.example nao encontrado." -ForegroundColor DarkYellow
}

if (-not (Test-Path "devices.json") -and (Test-Path "devices.json.example")) {
    Copy-Item "devices.json.example" "devices.json"
    Write-Host "devices.json criado a partir do exemplo (adicione seus dispositivos no painel)." -ForegroundColor Green
}

# 4. Dependencias + build
Write-Host "[4/4] Instalando dependencias e compilando..." -ForegroundColor Yellow
npm install
npm run build

Pop-Location

Write-Host "`n==========================================" -ForegroundColor Green
Write-Host "   INSTALACAO CONCLUIDA COM SUCESSO!      " -ForegroundColor Green
Write-Host "==========================================" -ForegroundColor Green
Write-Host "Para rodar:" -ForegroundColor Yellow
Write-Host "  cd `"$appDir`"" -ForegroundColor Cyan
Write-Host "  npm start        # producao (build)" -ForegroundColor Cyan
Write-Host "  npm run dev      # desenvolvimento (hot reload)" -ForegroundColor Cyan
Write-Host "  Acesse: http://localhost:3005" -ForegroundColor Cyan
Write-Host "Antes de usar: edite $appDir\.env (senha do admin) e devices.json (URL do backend)." -ForegroundColor Yellow
Write-Host "==========================================" -ForegroundColor Green
