import dotenv from 'dotenv';
dotenv.config();

import app from './app.js';
import { seedInitialUser } from './config/db.js';
import { initWebSocketServer } from './server/websocketServer.js';

const PORT = process.env.PORT || 5001;

async function startServer() {
  await seedInitialUser();
  initWebSocketServer(8080);

  app.listen(PORT, () => {
    console.log(`[Express REST API] Running on http://localhost:${PORT}`);
    console.log(`[Swagger Docs] Available at http://localhost:${PORT}/api/docs`);
  });
}

startServer();