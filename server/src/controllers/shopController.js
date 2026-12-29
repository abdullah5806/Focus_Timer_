import { prisma } from '../config/db.js';
import { getCurrentUser } from '../services/userContext.js';
import { toPublicUser } from '../utils/publicUser.js';

export async function getShopItems(req, res) {
  try {
    const user = await getCurrentUser(req);
    if (!user) return res.status(404).json({ error: 'User not found' });

    const items = await prisma.inventoryItem.findMany({
      where: { userId: user.id },
      orderBy: { price: 'asc' }
    });
    return res.json(items);
  } catch (error) {
    return res.status(500).json({ error: error.message });
  }
}

export async function purchaseItem(req, res) {
  try {
    const { itemId } = req.body;
    if (!itemId) return res.status(400).json({ error: 'itemId is required' });

    const user = await getCurrentUser(req);
    const item = user
      ? await prisma.inventoryItem.findFirst({ where: { id: itemId, userId: user.id } })
      : null;

    if (!user || !item) return res.status(404).json({ error: 'User or item not found' });
    if (item.isUnlocked) {
      return res.status(400).json({ error: 'Item is already owned.' });
    }
    if (user.coins < item.price) {
      return res.status(400).json({ error: 'Insufficient coins. Complete focus sessions to earn more coins.' });
    }

    const [updatedUser, updatedItem] = await prisma.$transaction([
      prisma.user.update({
        where: { id: user.id },
        data: { coins: { decrement: item.price } }
      }),
      prisma.inventoryItem.update({
        where: { id: itemId },
        data: { isUnlocked: true, equipped: true }
      })
    ]);

    return res.json({ success: true, user: toPublicUser(updatedUser), item: updatedItem });
  } catch (error) {
    return res.status(500).json({ error: error.message });
  }
}

export async function toggleEquip(req, res) {
  try {
    const { itemId, equipped } = req.body;
    if (!itemId) return res.status(400).json({ error: 'itemId is required' });

    const user = await getCurrentUser(req);
    const item = user
      ? await prisma.inventoryItem.findFirst({ where: { id: itemId, userId: user.id } })
      : null;
    if (!item) return res.status(404).json({ error: 'Item not found' });
    if (!item.isUnlocked) return res.status(400).json({ error: 'Item is not purchased yet.' });

    const newEquipped = typeof equipped === 'boolean' ? equipped : !item.equipped;

    const updated = await prisma.inventoryItem.update({
      where: { id: itemId },
      data: { equipped: newEquipped }
    });

    return res.json({ success: true, item: updated });
  } catch (error) {
    return res.status(500).json({ error: error.message });
  }
}

export async function updateItemPosition(req, res) {
  try {
    const { itemId, posX, posY, gridX, gridY } = req.body;
    if (!itemId) return res.status(400).json({ error: 'itemId is required' });

    const user = await getCurrentUser(req);
    const item = user
      ? await prisma.inventoryItem.findFirst({ where: { id: itemId, userId: user.id } })
      : null;
    if (!item) return res.status(404).json({ error: 'Item not found' });

    const updated = await prisma.inventoryItem.update({
      where: { id: itemId },
      data: {
        posX: Number(posX),
        posY: Number(posY),
        gridX: Number(gridX || 0),
        gridY: Number(gridY || 0)
      }
    });

    return res.json({ success: true, item: updated });
  } catch (error) {
    return res.status(500).json({ error: error.message });
  }
}

export async function getEquippedItems(req, res) {
  try {
    const user = await getCurrentUser(req);
    if (!user) return res.json([]);

    const equipped = await prisma.inventoryItem.findMany({
      where: { userId: user.id, equipped: true }
    });
    return res.json(equipped);
  } catch (error) {
    return res.status(500).json({ error: error.message });
  }
}
