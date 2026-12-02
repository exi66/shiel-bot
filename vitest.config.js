import { defineConfig } from 'vitest/config';

// Node-пакеты (bot, server, shared) — один проект, фронт — со своим vite.config.ts.
export default defineConfig({
  test: {
    projects: [{ test: { name: 'node', include: ['packages/{bot,server,shared}/test/**/*.test.js'] } }, 'packages/web'],
  },
});
