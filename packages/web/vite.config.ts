import { resolve } from 'node:path';
import tailwindcss from '@tailwindcss/vite';
import react from '@vitejs/plugin-react';
import { loadEnv } from 'vite';
import { defineConfig } from 'vitest/config';
import { readGitUrl, rootDir } from '@shiel/shared/meta';

// base остаётся '/': страница настроек живёт на /user/<token>, относительные пути к ассетам там сломались бы.
export default defineConfig(({ mode }) => {
  // Корневой .env (без префикса — забираем и не-VITE переменные).
  const env = loadEnv(mode, rootDir, '');

  return {
    plugins: [react(), tailwindcss()],
    define: {
      __GIT_URL__: JSON.stringify(readGitUrl()),
      __DISCORD_CLIENT_ID__: JSON.stringify(env.DISCORD_CLIENT_ID ?? ''),
    },
    resolve: {
      alias: {
        '@': resolve(import.meta.dirname, './src'),
      },
    },
    server: {
      // Проксируем API на Express-сервер во время разработки.
      proxy: {
        '/api': 'http://localhost:3000',
      },
    },
    test: {
      name: 'web',
      environment: 'node',
      include: ['test/**/*.test.ts'],
      setupFiles: ['src/lib/i18n.ts'],
    },
  };
});
