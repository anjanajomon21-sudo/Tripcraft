import { createApp } from './app.js';
import { connectDatabase } from './config/db.js';
import { env } from './config/env.js';

async function startServer() {
  await connectDatabase();

  const app = createApp();
  app.listen(env.port, () => {
    console.log(`[server] TripCraft API listening on port ${env.port} (${env.nodeEnv})`);
  });
}

startServer().catch((error) => {
  console.error('[server] Failed to start:', error);
  process.exit(1);
});
