import tailwindcss from '@tailwindcss/vite';
import react from '@vitejs/plugin-react';
import path from 'path';
import {defineConfig, loadEnv} from 'vite';

// Hosts aceitos pelo dev server: vem de ALLOWED_HOSTS no .env (config local).
// Default restrito, seguro para o repo público.
// Ex.: ALLOWED_HOSTS=localhost,127.0.0.1,meu-host.local,meu-host.tailnet.ts.net
const parseAllowedHosts = (raw: string | undefined): string[] =>
  (raw ?? 'localhost,127.0.0.1')
    .split(',')
    .map((h) => h.trim())
    .filter(Boolean);

export default defineConfig(({mode}) => {
  const env = loadEnv(mode, process.cwd(), '');
  return {
    plugins: [react(), tailwindcss()],
    resolve: {
      alias: {
        '@': path.resolve(__dirname, '.'),
      },
    },
    server: {
      // HMR is disabled in AI Studio via DISABLE_HMR env var.
      // Do not modify—file watching is disabled to prevent flickering during agent edits.
      hmr: process.env.DISABLE_HMR !== 'true',
      // Disable file watching when DISABLE_HMR is true to save CPU during agent edits.
      watch: process.env.DISABLE_HMR === 'true' ? null : {},
      allowedHosts: parseAllowedHosts(env.ALLOWED_HOSTS),
    },
  };
});
