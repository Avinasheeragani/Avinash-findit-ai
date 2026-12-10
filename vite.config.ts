import tailwindcss from '@tailwindcss/vite';
import react from '@vitejs/plugin-react';
import fs from 'fs';
import path from 'path';
import {defineConfig, loadEnv} from 'vite';

function resolveCloudWsConfig(rawAppUrl: string | undefined, serverPort: number) {
  const trimmed = rawAppUrl?.trim();
  if (trimmed && trimmed !== 'MY_APP_URL') {
    try {
      const parsed = new URL(trimmed);
      if (parsed.protocol === 'https:' || parsed.protocol === 'http:') {
        const isHttps = parsed.protocol === 'https:';
        return {
          path: '/vite-hmr',
          protocol: isHttps ? 'wss' : 'ws',
          host: parsed.hostname,
          clientPort: Number(parsed.port || (isHttps ? 443 : serverPort)),
        };
      }
    } catch {
      // Ignore malformed APP_URL and fall back to browser-relative WebSocket resolution.
    }
  }

  return {
    path: '/vite-hmr',
  };
}

export default defineConfig(({mode}) => {
  const loadedEnv = loadEnv(mode, __dirname, '');
  const disableHmr = process.env.DISABLE_HMR === 'true';
  const serverPort = Number(process.env.PORT || 3000);
  const rawAppUrl = process.env.APP_URL || loadedEnv.APP_URL;

  return {
    plugins: [
      react(),
      tailwindcss(),
      // Copies src/assets into dist/ so root-relative URLs like
      // "/src/assets/images/..." (e.g. generate_image output) still resolve
      // in production builds. Do not remove.
      {
        name: 'copy-unbundled-src-assets',
        apply: 'build',
        closeBundle(error?: Error): void {
          if (error) {
            return;
          }
          const distDir = path.resolve(__dirname, 'dist');
          const srcAssets = path.resolve(__dirname, 'src/assets');
          const distAssets = path.resolve(distDir, 'src/assets');
          if (fs.existsSync(distDir) && fs.existsSync(srcAssets)) {
            fs.cpSync(srcAssets, distAssets, {recursive: true, force: true});
          }
        },
      },
    ],
    resolve: {
      alias: {
        '@': path.resolve(__dirname, '.'),
      },
    },
    server: {
      host: '0.0.0.0',
      port: serverPort,
      allowedHosts: true,
      // HMR is disabled in AI Studio via DISABLE_HMR env var.
      // Do not modify—file watching is disabled to prevent flickering during agent edits.
      hmr: !disableHmr,
      ws: resolveCloudWsConfig(rawAppUrl, serverPort),
      // Disable file watching when DISABLE_HMR is true to save CPU during agent edits.
      watch: disableHmr ? null : {},
    },
  };
});
