import { WebSocketServer } from 'ws';
import { prisma } from '../config/db.js';

let wss = null;
let blockingEnabled = false;

export function initWebSocketServer(port = 8080) {
  wss = new WebSocketServer({ port });

  wss.on('connection', async (ws) => {
    console.log('[WebSocket] Chrome Extension client connected.');

    // Fetch current active blocklist from DB to initialize extension
    let activeSites = [];
    try {
      const dbSites = await prisma.blockList.findMany({
        where: { isActive: true },
        select: { domainUrl: true }
      });
      activeSites = dbSites.map((s) => s.domainUrl);
    } catch {
      activeSites = ['youtube.com', 'instagram.com', 'reddit.com', 'twitter.com', 'x.com', 'facebook.com'];
    }

    ws.send(JSON.stringify({
      type: blockingEnabled ? 'START_BLOCKING' : 'STOP_BLOCKING',
      blockingActive: blockingEnabled,
      blockedSites: activeSites,
      timestamp: new Date().toISOString()
    }));

    ws.on('message', async (message) => {
      try {
        const data = JSON.parse(message.toString());
        if (data.type === 'PING' && ws.readyState === 1) {
          ws.send(JSON.stringify({ type: 'PONG', blockingActive: blockingEnabled }));
        } else if (data.type === 'GET_STATUS' && ws.readyState === 1) {
          ws.send(JSON.stringify({
            type: 'STATUS_RESPONSE',
            blockingActive: blockingEnabled,
            connectedClients: wss.clients.size
          }));
        }
      } catch (error) {
        console.error('[WebSocket] Invalid extension message:', error);
      }
    });

    ws.on('close', () => {
      console.log('[WebSocket] Chrome Extension disconnected.');
    });

    ws.on('error', (err) => {
      console.error('[WebSocket] Client error:', err.message);
    });
  });

  console.log(`[WebSocket Server] Running on ws://localhost:${port}`);
}

export function broadcastBlockingEvent(enable, customSites = null) {
  if (!wss) return 0;
  blockingEnabled = enable;

  const payload = JSON.stringify({
    type: enable ? 'START_BLOCKING' : 'STOP_BLOCKING',
    blockingActive: enable,
    blockedSites: customSites,
    timestamp: new Date().toISOString()
  });

  let connectedClients = 0;
  wss.clients.forEach((client) => {
    if (client.readyState === 1) {
      client.send(payload);
      connectedClients += 1;
    }
  });

  console.log(`[WebSocket Broadcast] Blocking active: ${enable} | Clients notified: ${connectedClients}`);
  return connectedClients;
}

export function broadcastBlocklistUpdate(blockedSites) {
  if (!wss) return 0;

  const payload = JSON.stringify({
    type: 'UPDATE_BLOCKLIST',
    blockedSites,
    blockingActive: blockingEnabled,
    timestamp: new Date().toISOString()
  });

  let connectedClients = 0;
  wss.clients.forEach((client) => {
    if (client.readyState === 1) {
      client.send(payload);
      connectedClients += 1;
    }
  });

  console.log(`[WebSocket Broadcast] Blocklist updated | Clients notified: ${connectedClients}`);
  return connectedClients;
}

export function isBlockingActive() {
  return blockingEnabled;
}

export function getConnectedClientCount() {
  return wss ? wss.clients.size : 0;
}
