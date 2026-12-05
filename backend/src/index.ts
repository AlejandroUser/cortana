import path from 'node:path';
import { serve } from '@hono/node-server';
import { createDefenderApp } from './server.js';

const port = Number(process.env.CORTANA_PORT || 4317);
const projectRoot = path.resolve(process.cwd(), '..');
const { app, watchdog, close } = createDefenderApp({ projectRoot, expectedPort: port });

const server = serve({
  fetch: app.fetch,
  hostname: '127.0.0.1',
  port,
});

watchdog.start();
console.log(`Cortana Defender v2.1.0 escuchando en http://127.0.0.1:${port} (Watchdog activo)`);

const shutdown = () => {
  watchdog.stop();
  server.close(() => {
    close();
    process.exit(0);
  });
};

process.on('SIGINT', shutdown);
process.on('SIGTERM', shutdown);
