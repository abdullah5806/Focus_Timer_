import { createHash } from 'node:crypto';
import { prisma } from '../config/db.js';

export async function optionalAuth(req, res, next) {
  const authorization = req.get('authorization');
  if (!authorization) return next();

  const match = authorization.match(/^Bearer ([A-Za-z0-9_-]+)$/i);
  if (!match) {
    return res.status(401).json({ error: 'Your sign-in session is invalid. Please sign in again.' });
  }

  try {
    const tokenHash = createHash('sha256').update(match[1]).digest('hex');
    const session = await prisma.authSession.findUnique({
      where: { tokenHash },
      include: { user: true }
    });

    if (!session || session.expiresAt <= new Date()) {
      if (session) {
        await prisma.authSession.delete({ where: { id: session.id } });
      }
      return res.status(401).json({ error: 'Your sign-in session has expired. Please sign in again.' });
    }

    req.auth = {
      userId: session.userId,
      sessionId: session.id,
      user: session.user
    };
    return next();
  } catch (error) {
    console.error('optionalAuth error:', error);
    return res.status(500).json({ error: 'Could not verify your sign-in session.' });
  }
}
