import { prisma } from '../config/db.js';
import { broadcastBlocklistUpdate } from '../server/websocketServer.js';
import { getCurrentUser } from '../services/userContext.js';

function normalizeDomain(input) {
  if (!input || typeof input !== 'string') {
    throw new Error('Please enter a valid website domain.');
  }

  const cleaned = input.trim().toLowerCase();
  const hasProtocol = /^[a-z][a-z\d+.-]*:\/\//i.test(cleaned);
  let url;

  try {
    url = new URL(hasProtocol ? cleaned : `https://${cleaned}`);
  } catch {
    throw new Error('Please enter a valid website domain, e.g. youtube.com.');
  }

  let hostname = url.hostname.toLowerCase().replace(/^www\./, '').replace(/\.$/, '');
  const labels = hostname.split('.');
  const validHostname =
    hostname.length <= 253 &&
    labels.every(
      (label) => label.length > 0 && label.length <= 63 && /^[a-z\d](?:[a-z\d-]*[a-z\d])?$/i.test(label)
    );

  if (!validHostname) {
    throw new Error('Invalid website domain format.');
  }

  return hostname;
}

async function syncExtensionBlocklist(userId) {
  try {
    const activeEntries = await prisma.blockList.findMany({
      where: { userId, isActive: true },
      select: { domainUrl: true }
    });
    const sites = activeEntries.map((e) => e.domainUrl);
    broadcastBlocklistUpdate(sites);
  } catch (err) {
    console.error('Failed to sync extension blocklist:', err);
  }
}

export async function getBlocklist(req, res) {
  try {
    const user = await getCurrentUser(req);
    if (!user) return res.status(404).json({ error: 'User not found' });

    const list = await prisma.blockList.findMany({
      where: { userId: user.id },
      orderBy: { createdAt: 'desc' }
    });
    return res.json(list);
  } catch (error) {
    return res.status(500).json({ error: error.message });
  }
}

export async function addDomain(req, res) {
  try {
    const { domainUrl, category = 'Social Media' } = req.body;
    const hostname = normalizeDomain(domainUrl);

    const user = await getCurrentUser(req);
    if (!user) return res.status(404).json({ error: 'User not found' });

    // Check if already exists
    const existing = await prisma.blockList.findFirst({
      where: { userId: user.id, domainUrl: hostname }
    });

    if (existing) {
      if (!existing.isActive) {
        const reactivated = await prisma.blockList.update({
          where: { id: existing.id },
          data: { isActive: true, category }
        });
        await syncExtensionBlocklist(user.id);
        return res.json({ success: true, item: reactivated, message: 'Domain reactivated in blocklist.' });
      }
      return res.status(400).json({ error: `${hostname} is already in the blocklist.` });
    }

    const item = await prisma.blockList.create({
      data: {
        userId: user.id,
        domainUrl: hostname,
        category,
        isActive: true
      }
    });

    await syncExtensionBlocklist(user.id);
    return res.status(201).json({ success: true, item });
  } catch (error) {
    return res.status(400).json({ error: error.message });
  }
}

export async function toggleDomain(req, res) {
  try {
    const { id } = req.params;
    const { isActive } = req.body;

    const user = await getCurrentUser(req);
    const item = user
      ? await prisma.blockList.findFirst({ where: { id, userId: user.id } })
      : null;
    if (!item) return res.status(404).json({ error: 'Blocklist item not found' });

    const updated = await prisma.blockList.update({
      where: { id },
      data: { isActive: typeof isActive === 'boolean' ? isActive : !item.isActive }
    });

    await syncExtensionBlocklist(item.userId);
    return res.json({ success: true, item: updated });
  } catch (error) {
    return res.status(500).json({ error: error.message });
  }
}

export async function deleteDomain(req, res) {
  try {
    const { id } = req.params;
    const user = await getCurrentUser(req);
    const item = user
      ? await prisma.blockList.findFirst({ where: { id, userId: user.id } })
      : null;
    if (!item) return res.status(404).json({ error: 'Blocklist item not found' });

    await prisma.blockList.delete({ where: { id } });
    await syncExtensionBlocklist(item.userId);

    return res.json({ success: true, message: 'Domain removed from blocklist.' });
  } catch (error) {
    return res.status(500).json({ error: error.message });
  }
}
