import tailwindcss from '@tailwindcss/vite';
import react from '@vitejs/plugin-react';
import fs from 'fs';
import path from 'path';
import {defineConfig} from 'vite';

function resolveAllowedHosts(): string[] | undefined {
  const hosts = new Set<string>();

  if (process.env.VITE_ALLOWED_HOSTS) {
    for (const entry of process.env.VITE_ALLOWED_HOSTS.split(',')) {
      const trimmed = entry.trim();
      if (trimmed) hosts.add(trimmed);
    }
  }

  if (process.env.APP_URL) {
    try {
      const hostname = new URL(process.env.APP_URL).hostname;
      if (hostname) {
        hosts.add(hostname);
        if (hostname.startsWith('ais-dev-')) {
          hosts.add(hostname.replace(/^ais-dev-/, 'ais-pre-'));
        }
      }
    } catch {
      // Ignore malformed APP_URL
    }
  }

  return hosts.size > 0 ? Array.from(hosts) : undefined;
}

export default defineConfig(() => {
  const projectDir = import.meta.dirname;
  const allowedHosts = resolveAllowedHosts();

  return {
    // Default to root '/' for local/AI Studio; set GITHUB_PAGES=true for GitHub Pages project-site builds.
    base: process.env.GITHUB_PAGES === 'true' ? '/heartpost/' : '/',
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
          const distDir = path.resolve(projectDir, 'dist');
          const srcAssets = path.resolve(projectDir, 'src/assets');
          const distAssets = path.resolve(distDir, 'src/assets');
          if (fs.existsSync(distDir) && fs.existsSync(srcAssets)) {
            fs.cpSync(srcAssets, distAssets, {recursive: true, force: true});
          }
        },
      },
    ],
    resolve: {
      alias: {
        '@': path.resolve(projectDir, '.'),
      },
    },
    server: {
      host: '0.0.0.0',
      port: 3000,
      ...(allowedHosts ? {allowedHosts} : {}),
      // HMR is disabled in AI Studio via DISABLE_HMR env var.
      // Do not modify—file watching is disabled to prevent flickering during agent edits.
      hmr: process.env.DISABLE_HMR !== 'true',
      // Disable file watching when DISABLE_HMR is true to save CPU during agent edits.
      watch: process.env.DISABLE_HMR === 'true' ? null : {},
    },
  };
});
