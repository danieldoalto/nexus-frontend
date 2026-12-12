#!/usr/bin/env bash

set -u

APP_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
PID_FILE="$APP_DIR/.nexus-control-app.pid"
LOG_FILE="$APP_DIR/.nexus-control-app.log"

read_port() {
  local env_file=""
  local port=""

  if [[ -f "$APP_DIR/.env" ]]; then
    env_file="$APP_DIR/.env"
  elif [[ -f "$APP_DIR/.env.example" ]]; then
    env_file="$APP_DIR/.env.example"
  fi

  if [[ -n "$env_file" ]]; then
    port="$(grep -E '^PORT=' "$env_file" | tail -n 1 | cut -d '=' -f 2- | tr -d '[:space:]')"
  fi

  if [[ -z "$port" ]]; then
    port="3000"
  fi

  printf '%s\n' "$port"
}

PORT="$(read_port)"

print_header() {
  printf '\nNexus Control App Manager\n'
  printf 'Projeto: %s\n' "$APP_DIR"
  printf 'Porta configurada: %s\n\n' "$PORT"
}

pid_is_alive() {
  local pid="$1"
  [[ -n "$pid" ]] && kill -0 "$pid" 2>/dev/null
}

deps_ready() {
  [[ -x "$APP_DIR/node_modules/.bin/tsx" ]]
}

install_dependencies() {
  print_header
  printf 'As dependências do projeto não estão instaladas.\n'
  printf 'Executando `npm install` em %s...\n\n' "$APP_DIR"

  (
    cd "$APP_DIR" || exit 1
    npm install
  )
}

ensure_dependencies() {
  local answer=""

  if deps_ready; then
    return 0
  fi

  print_header
  printf 'Dependências ausentes: `node_modules/.bin/tsx` não foi encontrado.\n'
  printf 'Sem isso, `npm run dev` não consegue iniciar o app.\n\n'

  if [[ "${1:-}" == "--auto-install" ]]; then
    install_dependencies
    return $?
  fi

  read -r -p 'Deseja rodar `npm install` agora? [s/N]: ' answer
  case "$answer" in
    s|S|sim|SIM|y|Y|yes|YES)
      install_dependencies
      ;;
    *)
      printf 'Inicialização cancelada até instalar as dependências.\n'
      return 1
      ;;
  esac
}

port_pids() {
  if command -v lsof >/dev/null 2>&1; then
    lsof -tiTCP:"$PORT" -sTCP:LISTEN 2>/dev/null | sort -u
  elif command -v ss >/dev/null 2>&1; then
    ss -ltnp 2>/dev/null | awk -v port=":$PORT" '$4 ~ port {print $NF}' | grep -oE 'pid=[0-9]+' | cut -d '=' -f 2 | sort -u
  fi
}

app_pids() {
  {
    if [[ -f "$PID_FILE" ]]; then
      cat "$PID_FILE"
    fi
    pgrep -f "tsx server.ts" 2>/dev/null
    pgrep -f "dist/server.cjs" 2>/dev/null
    port_pids
  } | awk 'NF' | sort -u
}

show_processes() {
  local pids
  pids="$(app_pids)"

  print_header
  printf 'Arquivo PID: %s\n' "$PID_FILE"
  printf 'Arquivo de log: %s\n\n' "$LOG_FILE"

  if [[ -z "$pids" ]]; then
    printf 'Nenhum processo ativo do app foi encontrado.\n'
    return 0
  fi

  printf 'Processos ativos:\n'
  while IFS= read -r pid; do
    [[ -z "$pid" ]] && continue
    ps -fp "$pid" 2>/dev/null || true
  done <<< "$pids"
}

start_app() {
  local existing
  existing="$(app_pids)"

  if [[ -n "$existing" ]]; then
    print_header
    printf 'O app já parece estar em execução.\n\n'
    show_processes
    return 0
  fi

  if [[ ! -f "$APP_DIR/package.json" ]]; then
    printf 'package.json não encontrado em %s\n' "$APP_DIR"
    return 1
  fi

  if ! command -v npm >/dev/null 2>&1; then
    printf 'npm não encontrado no PATH.\n'
    return 1
  fi

  if ! ensure_dependencies; then
    return 1
  fi

  print_header
  printf 'Iniciando o app com `npm run dev`...\n'
  printf 'Log: %s\n' "$LOG_FILE"

  (
    cd "$APP_DIR" || exit 1
    : > "$LOG_FILE"
    setsid npm run dev >>"$LOG_FILE" 2>&1 &
    echo "$!" > "$PID_FILE"
  )

  sleep 3

  if [[ -f "$PID_FILE" ]] && pid_is_alive "$(cat "$PID_FILE")"; then
    printf 'App iniciado com sucesso.\n'
    show_processes
    return 0
  fi

  printf 'Falha ao iniciar o app. Últimas linhas do log:\n\n'
  tail -n 20 "$LOG_FILE" 2>/dev/null || true
  rm -f "$PID_FILE"
  return 1
}

stop_pid_group() {
  local pid="$1"

  if ! pid_is_alive "$pid"; then
    return 0
  fi

  kill -TERM -- "-$pid" 2>/dev/null || kill -TERM "$pid" 2>/dev/null || true

  for _ in 1 2 3 4 5; do
    if ! pid_is_alive "$pid"; then
      return 0
    fi
    sleep 1
  done

  kill -KILL -- "-$pid" 2>/dev/null || kill -KILL "$pid" 2>/dev/null || true
}

stop_app() {
  local pids
  pids="$(app_pids)"

  print_header

  if [[ -z "$pids" ]]; then
    printf 'Nenhum processo ativo do app foi encontrado.\n'
    rm -f "$PID_FILE"
    return 0
  fi

  printf 'Encerrando processos do app...\n'
  while IFS= read -r pid; do
    [[ -z "$pid" ]] && continue
    stop_pid_group "$pid"
  done <<< "$pids"

  rm -f "$PID_FILE"
  sleep 1

  if [[ -n "$(app_pids)" ]]; then
    printf 'Alguns processos ainda permanecem ativos:\n\n'
    show_processes
    return 1
  fi

  printf 'App encerrado com sucesso.\n'
}

interactive_menu() {
  local option=""

  while true; do
    print_header
    printf '1) Iniciar app\n'
    printf '2) Matar app\n'
    printf '3) Listar processos ativos\n'
    printf '4) Instalar dependências\n'
    printf '5) Sair\n\n'
    read -r -p 'Escolha uma opção: ' option

    case "$option" in
      1)
        start_app
        ;;
      2)
        stop_app
        ;;
      3)
        show_processes
        ;;
      4)
        install_dependencies
        ;;
      5)
        printf 'Saindo.\n'
        break
        ;;
      *)
        printf 'Opção inválida.\n'
        ;;
    esac

    printf '\n'
    read -r -p 'Pressione Enter para continuar...' _
  done
}

case "${1:-menu}" in
  start)
    start_app
    ;;
  install|deps)
    install_dependencies
    ;;
  stop|kill)
    stop_app
    ;;
  list|status|ps)
    show_processes
    ;;
  menu)
    interactive_menu
    ;;
  *)
    printf 'Uso: %s [menu|start|install|deps|stop|kill|list|status|ps]\n' "$(basename "$0")"
    exit 1
    ;;
esac
