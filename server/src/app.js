import express from 'express';
import cors from 'cors';
import userRoutes from './routes/userRoutes.js';
import sessionRoutes from './routes/sessionRoutes.js';
import shopRoutes from './routes/shopRoutes.js';
import blocklistRoutes from './routes/blocklistRoutes.js';
import { broadcastBlockingEvent, isBlockingActive, getConnectedClientCount } from './server/websocketServer.js';
import { setupSwagger } from './docs/swagger.js';
import { prisma } from './config/db.js';
import { optionalAuth } from './middleware/optionalAuth.js';
import { getCurrentUserId } from './services/userContext.js';

const app = express();

app.use(cors());
app.use(express.json());

// Initialize Swagger Documentation UI
setupSwagger(app);

// API Endpoints
app.use('/api/users', userRoutes);
app.use('/api/sessions', optionalAuth, sessionRoutes);
app.use('/api/shop', optionalAuth, shopRoutes);
app.use('/api/blocklist', optionalAuth, blocklistRoutes);

/**
 * @openapi
 * /api/blocker/toggle:
 *   post:
 *     summary: Toggle Extension Web Enforcement
 *     description: Sends WebSocket message to Chrome Extension to start or stop website blocking.
 */
app.post('/api/blocker/toggle', optionalAuth, async (req, res) => {
  const { enable } = req.body;
  if (typeof enable !== 'boolean') {
    return res.status(400).json({ error: 'The enable field must be a boolean.' });
  }

  try {
    const dbSites = await prisma.blockList.findMany({
      where: { isActive: true, userId: getCurrentUserId(req) },
      select: { domainUrl: true }
    });
    const activeSites = dbSites.map((site) => site.domainUrl);
    const connectedClients = broadcastBlockingEvent(enable, activeSites);
    return res.json({
      success: true,
      enable,
      connectedClients,
      activeSitesCount: activeSites.length,
      activeSites
    });
  } catch (error) {
    console.error('toggle blocker error:', error);
    return res.status(500).json({ error: 'Could not load the active blocklist.' });
  }
});

/**
 * @openapi
 * /api/blocker/status:
 *   get:
 *     summary: Get Blocker and WebSocket Status
 */
app.get('/api/blocker/status', optionalAuth, (req, res) => {
  return res.json({
    blockingActive: isBlockingActive(),
    connectedClients: getConnectedClientCount()
  });
});

export default app;
