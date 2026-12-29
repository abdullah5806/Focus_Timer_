import { prisma } from '../config/db.js';
import { getCurrentUser, GUEST_USER_ID } from '../services/userContext.js';
import { toPublicUser } from '../utils/publicUser.js';

export async function completeSession(req, res) {
  try {
    const { durationMins = 25, sessionType = 'focus' } = req.body;
    if (!Number.isInteger(durationMins) || durationMins < 1 || durationMins > 180) {
      return res.status(400).json({ error: 'durationMins must be an integer between 1 and 180.' });
    }
    if (!['focus', 'shortBreak', 'longBreak'].includes(sessionType)) {
      return res.status(400).json({ error: 'sessionType must be focus, shortBreak, or longBreak.' });
    }

    const isFocusSession = sessionType === 'focus';
    const coinsEarned = isFocusSession
      ? Math.max(5, Math.round((durationMins / 25) * 10))
      : 0;

    let user = await getCurrentUser(req);
    if (!user) {
      user = await prisma.user.create({
        data: { id: GUEST_USER_ID, coins: 100, streak: 1, totalFocusMins: 0 }
      });
    }

    let newStreak = user.streak;
    const now = new Date();
    if (isFocusSession) {
      const utcDay = (date) => Date.UTC(date.getUTCFullYear(), date.getUTCMonth(), date.getUTCDate());
      const daysSinceStudy = user.lastStudyAt
        ? Math.floor((utcDay(now) - utcDay(new Date(user.lastStudyAt))) / 86400000)
        : null;
      newStreak = daysSinceStudy === 0
        ? user.streak
        : daysSinceStudy === 1
          ? user.streak + 1
          : 1;
    }

    const userUpdate = { coins: { increment: coinsEarned } };
    if (isFocusSession) {
      userUpdate.totalFocusMins = { increment: durationMins };
      userUpdate.streak = newStreak;
      userUpdate.lastStudyAt = now;
    }

    const [session, updatedUser] = await prisma.$transaction([
      prisma.focusSession.create({
        data: {
          userId: user.id,
          durationMins,
          completed: true,
          coinsEarned,
          sessionType,
          startedAt: new Date(now.getTime() - durationMins * 60 * 1000),
          completedAt: now
        }
      }),
      prisma.user.update({
        where: { id: user.id },
        data: userUpdate
      })
    ]);

    return res.json({
      success: true,
      coinsEarned,
      user: toPublicUser(updatedUser),
      session
    });
  } catch (error) {
    console.error('completeSession error:', error);
    return res.status(500).json({ error: error.message });
  }
}

export async function abortSession(req, res) {
  try {
    const { durationMins = 0, reason = 'Aborted early by user' } = req.body;
    if (!Number.isInteger(durationMins) || durationMins < 0 || durationMins > 180) {
      return res.status(400).json({ error: 'durationMins must be an integer between 0 and 180.' });
    }
    if (typeof reason !== 'string' || reason.length > 500) {
      return res.status(400).json({ error: 'reason must be a string no longer than 500 characters.' });
    }

    const user = await getCurrentUser(req);
    if (!user) return res.status(404).json({ error: 'User not found' });

    const session = await prisma.focusSession.create({
      data: {
        userId: user.id,
        durationMins: Number(durationMins),
        completed: false,
        coinsEarned: 0,
        sessionType: 'focus',
        abortReason: reason,
        startedAt: new Date(Date.now() - durationMins * 60 * 1000),
        completedAt: new Date()
      }
    });

    return res.json({
      success: true,
      coinsEarned: 0,
      session,
      message: 'Session aborted. 0 coins awarded.'
    });
  } catch (error) {
    console.error('abortSession error:', error);
    return res.status(500).json({ error: error.message });
  }
}

export async function getSessionHistory(req, res) {
  try {
    const requestedLimit = Number(req.query.limit) || 20;
    const limit = Math.min(100, Math.max(1, Math.floor(requestedLimit)));
    const user = await getCurrentUser(req);
    if (!user) return res.json([]);

    const sessions = await prisma.focusSession.findMany({
      where: { userId: user.id },
      orderBy: { completedAt: 'desc' },
      take: limit
    });

    return res.json(sessions);
  } catch (error) {
    return res.status(500).json({ error: error.message });
  }
}

export async function getAnalytics(req, res) {
  try {
    const user = await getCurrentUser(req);
    if (!user) return res.status(404).json({ error: 'User not found' });

    const allSessions = await prisma.focusSession.findMany({
      where: { userId: user.id },
      orderBy: { completedAt: 'desc' }
    });

    const focusSessions = allSessions.filter((session) => session.sessionType === 'focus');
    const totalSessions = focusSessions.length;
    const completedSessions = focusSessions.filter((session) => session.completed).length;
    const abortedSessions = focusSessions.filter((session) => !session.completed).length;
    const completionRate = totalSessions > 0 ? Math.round((completedSessions / totalSessions) * 100) : 0;
    
    const totalCoinsEarned = focusSessions.reduce((acc, session) => acc + session.coinsEarned, 0);

    // Calculate weekly distribution (Mon-Sun for the past 7 days)
    const dayNames = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
    const now = new Date();
    const weeklyData = [];

    for (let i = 6; i >= 0; i--) {
      const targetDate = new Date();
      targetDate.setDate(now.getDate() - i);
      targetDate.setHours(0, 0, 0, 0);

      const nextDate = new Date(targetDate);
      nextDate.setDate(targetDate.getDate() + 1);

      const daySessions = focusSessions.filter((session) => {
        const sessionDate = new Date(session.completedAt);
        return sessionDate >= targetDate && sessionDate < nextDate && session.completed;
      });

      const dayMins = daySessions.reduce((acc, session) => acc + session.durationMins, 0);
      const dayCoins = daySessions.reduce((acc, session) => acc + session.coinsEarned, 0);

      weeklyData.push({
        day: dayNames[targetDate.getDay()],
        date: targetDate.toLocaleDateString('en-US', { month: 'short', day: 'numeric' }),
        minutes: dayMins,
        sessionsCount: daySessions.length,
        coins: dayCoins
      });
    }

    return res.json({
      totalFocusMins: user.totalFocusMins,
      streak: user.streak,
      coins: user.coins,
      totalSessions,
      completedSessions,
      abortedSessions,
      completionRate,
      totalCoinsEarned,
      weeklyData,
      recentSessions: focusSessions.slice(0, 10)
    });
  } catch (error) {
    console.error('getAnalytics error:', error);
    return res.status(500).json({ error: error.message });
  }
}
