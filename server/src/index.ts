import { buildServer } from './app.js';
import { initDatabase } from './db/index.js';

const PORT = Number(process.env.PORT || 3000);
const HOST = process.env.HOST || '0.0.0.0';

async function start() {
  try {
    await initDatabase();
    const app = buildServer();
    await app.listen({ port: PORT, host: HOST });
    app.log.info(`Git Pensive listening on http://${HOST}:${PORT}`);
  } catch (err) {
    console.error('Failed to start Git Pensive server:', err);
    process.exit(1);
  }
}

start();

