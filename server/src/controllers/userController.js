import { prisma } from '../config/db.js';
import { getCurrentUser, GUEST_USER_ID } from '../services/userContext.js';
import { toPublicUser } from '../utils/publicUser.js';

export async function getUserProfile(req, res) {
  try {
    let user = await getCurrentUser(req, {
      include: {
        _count: {
          select: { sessions: true }
        }
      }
    });

    if (!user) {
      if (req.auth) {
        return res.status(401).json({ error: 'Your account could not be found. Please sign in again.' });
      }
      user = await prisma.user.create({
        data: {
          id: GUEST_USER_ID,
          coins: 160,
          streak: 5,
          totalFocusMins: 325,
          lastStudyAt: new Date()
        },
        include: {
          _count: {
            select: { sessions: true }
          }
        }
      });
    }

    return res.json(toPublicUser(user));
  } catch (error) {
    console.error('getUserProfile error:', error);
    return res.status(500).json({ error: error.message });
  }
}

export async function resetUserData(req, res) {
  try {
    const user = await getCurrentUser(req);
    if (!user) return res.status(404).json({ error: 'User not found' });

    const updated = await prisma.user.update({
      where: { id: user.id },
      data: {
        coins: 150,
        streak: 1,
        totalFocusMins: 25,
        lastStudyAt: new Date()
      }
    });

    return res.json({ success: true, user: toPublicUser(updated) });
  } catch (error) {
    return res.status(500).json({ error: error.message });
  }
}
