import pkg from '@prisma/client';
const { PrismaClient } = pkg;

export const prisma = new PrismaClient();

export async function seedInitialUser() {
  try {
    const userCount = await prisma.user.count();
    if (userCount === 0) {
      const user = await prisma.user.create({
        data: {
          id: 'user-1',
          coins: 160,
          streak: 5,
          totalFocusMins: 325,
          lastStudyAt: new Date()
        }
      });

      // Seed catalog items
      const catalog = [
        {
          id: 'desk-lamp',
          name: "Patina Banker's Brass Lamp",
          type: 'LAMP',
          category: 'Lighting',
          description: 'Solid aged bronze neck with verdigris enamel hood and warm halogen glow.',
          price: 40,
          assetPath: 'desk-lamp.png',
          isUnlocked: true,
          equipped: true,
          posX: 220,
          posY: 220,
          gridX: 2,
          gridY: 1,
          userId: user.id
        },
        {
          id: 'monitor-dual',
          name: 'Silver Curved Ultra-Wide Displays',
          type: 'MONITOR',
          category: 'Hardware',
          description: 'Dual 34-inch frameless displays on brushed aluminum arms showing live terminal feeds.',
          price: 120,
          assetPath: 'monitor.png',
          isUnlocked: true,
          equipped: true,
          posX: 400,
          posY: 195,
          gridX: 4,
          gridY: 1,
          userId: user.id
        },
        {
          id: 'plant-pothos',
          name: 'Verdigris Glazed Bonsai & Pothos',
          type: 'PLANT',
          category: 'Greenery',
          description: 'Thriving lush foliage inside a handcrafted oxidized bronze ceramic planter.',
          price: 35,
          assetPath: 'plant.png',
          isUnlocked: true,
          equipped: true,
          posX: 590,
          posY: 225,
          gridX: 6,
          gridY: 1,
          userId: user.id
        },
        {
          id: 'clock-chronometer',
          name: 'Bronze Gearwork Chronometer',
          type: 'CLOCK',
          category: 'Timepieces',
          description: 'Exposed brass escapement and moving escapement wheel marking every focus second.',
          price: 65,
          assetPath: 'clock.png',
          isUnlocked: false,
          equipped: false,
          posX: 290,
          posY: 180,
          gridX: 3,
          gridY: 0,
          userId: user.id
        },
        {
          id: 'audio-pewter',
          name: 'Brushed Pewter Studio Monitors',
          type: 'AUDIO',
          category: 'Audio',
          description: 'Audiophile nearfield speakers with patina bronze cone rings and acoustic dampening.',
          price: 85,
          assetPath: 'audio.png',
          isUnlocked: false,
          equipped: false,
          posX: 510,
          posY: 185,
          gridX: 5,
          gridY: 0,
          userId: user.id
        },
        {
          id: 'coffee-espresso',
          name: 'Steampunk Brass Espresso Machine',
          type: 'COFFEE',
          category: 'Station',
          description: 'Vintage dual-boiler espresso machine with rising steam pressure gauge.',
          price: 55,
          assetPath: 'coffee.png',
          isUnlocked: false,
          equipped: false,
          posX: 660,
          posY: 240,
          gridX: 7,
          gridY: 1,
          userId: user.id
        },
        {
          id: 'chair-chesterfield',
          name: 'Tufted Bronze-Leather Executive Chair',
          type: 'CHAIR',
          category: 'Ergonomics',
          description: 'Ergonomic lumbar support wrapped in antiqued cognac leather and silver rivets.',
          price: 95,
          assetPath: 'chair.png',
          isUnlocked: false,
          equipped: false,
          posX: 400,
          posY: 330,
          gridX: 4,
          gridY: 3,
          userId: user.id
        },
        {
          id: 'theme-rain',
          name: 'Patina Rainstorm Soundscape',
          type: 'THEME',
          category: 'Ambience',
          description: 'Procedural soothing raindrops drumming against aged bronze gutters.',
          price: 50,
          assetPath: 'ambient-rain.mp3',
          isUnlocked: true,
          equipped: true,
          posX: 0,
          posY: 0,
          gridX: 0,
          gridY: 0,
          userId: user.id
        }
      ];

      for (const item of catalog) {
        await prisma.inventoryItem.create({ data: item });
      }

      // Seed default blocklist
      const defaultBlocklist = [
        { domainUrl: 'youtube.com', category: 'Streaming', isActive: true, userId: user.id },
        { domainUrl: 'instagram.com', category: 'Social Media', isActive: true, userId: user.id },
        { domainUrl: 'reddit.com', category: 'Social Media', isActive: true, userId: user.id },
        { domainUrl: 'twitter.com', category: 'Social Media', isActive: true, userId: user.id },
        { domainUrl: 'x.com', category: 'Social Media', isActive: true, userId: user.id },
        { domainUrl: 'facebook.com', category: 'Social Media', isActive: true, userId: user.id },
        { domainUrl: 'tiktok.com', category: 'Social Media', isActive: true, userId: user.id },
        { domainUrl: 'netflix.com', category: 'Streaming', isActive: true, userId: user.id },
        { domainUrl: 'twitch.tv', category: 'Streaming', isActive: true, userId: user.id }
      ];

      for (const entry of defaultBlocklist) {
        await prisma.blockList.create({ data: entry });
      }

      // Seed realistic past sessions for the last 7 days
      const daysAgo = (days, hours = 10, minutes = 0) => {
        const d = new Date();
        d.setDate(d.getDate() - days);
        d.setHours(hours, minutes, 0, 0);
        return d;
      };

      const pastSessions = [
        { durationMins: 25, completed: true, coinsEarned: 10, sessionType: 'focus', startedAt: daysAgo(6, 9), completedAt: daysAgo(6, 9, 25), userId: user.id },
        { durationMins: 25, completed: true, coinsEarned: 10, sessionType: 'focus', startedAt: daysAgo(6, 11), completedAt: daysAgo(6, 11, 25), userId: user.id },
        { durationMins: 25, completed: true, coinsEarned: 10, sessionType: 'focus', startedAt: daysAgo(5, 14), completedAt: daysAgo(5, 14, 25), userId: user.id },
        { durationMins: 25, completed: true, coinsEarned: 10, sessionType: 'focus', startedAt: daysAgo(5, 15), completedAt: daysAgo(5, 15, 25), userId: user.id },
        { durationMins: 25, completed: true, coinsEarned: 10, sessionType: 'focus', startedAt: daysAgo(4, 10), completedAt: daysAgo(4, 10, 25), userId: user.id },
        { durationMins: 25, completed: true, coinsEarned: 10, sessionType: 'focus', startedAt: daysAgo(3, 16), completedAt: daysAgo(3, 16, 25), userId: user.id },
        { durationMins: 25, completed: true, coinsEarned: 10, sessionType: 'focus', startedAt: daysAgo(3, 17), completedAt: daysAgo(3, 17, 25), userId: user.id },
        { durationMins: 25, completed: true, coinsEarned: 10, sessionType: 'focus', startedAt: daysAgo(2, 9), completedAt: daysAgo(2, 9, 25), userId: user.id },
        { durationMins: 25, completed: true, coinsEarned: 10, sessionType: 'focus', startedAt: daysAgo(2, 10), completedAt: daysAgo(2, 10, 25), userId: user.id },
        { durationMins: 25, completed: true, coinsEarned: 10, sessionType: 'focus', startedAt: daysAgo(1, 14), completedAt: daysAgo(1, 14, 25), userId: user.id },
        { durationMins: 25, completed: true, coinsEarned: 10, sessionType: 'focus', startedAt: daysAgo(1, 15), completedAt: daysAgo(1, 15, 25), userId: user.id },
        { durationMins: 25, completed: true, coinsEarned: 10, sessionType: 'focus', startedAt: daysAgo(0, 10), completedAt: daysAgo(0, 10, 25), userId: user.id },
        { durationMins: 25, completed: true, coinsEarned: 10, sessionType: 'focus', startedAt: daysAgo(0, 11), completedAt: daysAgo(0, 11, 25), userId: user.id },
        { durationMins: 15, completed: false, coinsEarned: 0, sessionType: 'focus', abortReason: 'User paused or aborted early', startedAt: daysAgo(2, 13), completedAt: daysAgo(2, 13, 15), userId: user.id }
      ];

      for (const s of pastSessions) {
        await prisma.focusSession.create({ data: s });
      }

      console.log('[SQLite Database] Default user profile, shop catalog, blocklist, and session history seeded successfully.');
    }
  } catch (error) {
    console.error('[SQLite Database] Seed error:', error);
  }
}
