const starterItems = [
  {
    name: "Patina Banker's Brass Lamp",
    type: 'LAMP',
    category: 'Lighting',
    description: 'A warm brass lamp for your focus workspace.',
    price: 40,
    assetPath: 'desk-lamp.png',
    isUnlocked: true,
    equipped: true,
    posX: 220,
    posY: 220,
    gridX: 2,
    gridY: 1
  },
  {
    name: 'Silver Curved Ultra-Wide Displays',
    type: 'MONITOR',
    category: 'Hardware',
    description: 'A dual-display setup for your workspace.',
    price: 120,
    assetPath: 'monitor.png',
    isUnlocked: true,
    equipped: true,
    posX: 400,
    posY: 195,
    gridX: 4,
    gridY: 1
  },
  {
    name: 'Verdigris Glazed Bonsai & Pothos',
    type: 'PLANT',
    category: 'Greenery',
    description: 'A little greenery for your desk.',
    price: 35,
    assetPath: 'plant.png',
    isUnlocked: true,
    equipped: true,
    posX: 590,
    posY: 225,
    gridX: 6,
    gridY: 1
  },
  {
    name: 'Bronze Gearwork Chronometer',
    type: 'CLOCK',
    category: 'Timepieces',
    description: 'A mechanical clock for your workspace.',
    price: 65,
    assetPath: 'clock.png',
    isUnlocked: false,
    equipped: false,
    posX: 290,
    posY: 180,
    gridX: 3,
    gridY: 0
  },
  {
    name: 'Brushed Pewter Studio Monitors',
    type: 'AUDIO',
    category: 'Audio',
    description: 'Studio speakers for your desk.',
    price: 85,
    assetPath: 'audio.png',
    isUnlocked: false,
    equipped: false,
    posX: 510,
    posY: 185,
    gridX: 5,
    gridY: 0
  },
  {
    name: 'Steampunk Brass Espresso Machine',
    type: 'COFFEE',
    category: 'Station',
    description: 'A coffee station for your focus breaks.',
    price: 55,
    assetPath: 'coffee.png',
    isUnlocked: false,
    equipped: false,
    posX: 660,
    posY: 240,
    gridX: 7,
    gridY: 1
  },
  {
    name: 'Tufted Bronze-Leather Executive Chair',
    type: 'CHAIR',
    category: 'Ergonomics',
    description: 'A comfortable chair for longer focus sessions.',
    price: 95,
    assetPath: 'chair.png',
    isUnlocked: false,
    equipped: false,
    posX: 400,
    posY: 330,
    gridX: 4,
    gridY: 3
  },
  {
    name: 'Patina Rainstorm Soundscape',
    type: 'THEME',
    category: 'Ambience',
    description: 'A gentle rain soundscape.',
    price: 50,
    assetPath: 'ambient-rain.mp3',
    isUnlocked: true,
    equipped: true,
    posX: 0,
    posY: 0,
    gridX: 0,
    gridY: 0
  }
];

const starterBlocklist = [
  { domainUrl: 'youtube.com', category: 'Streaming' },
  { domainUrl: 'instagram.com', category: 'Social Media' },
  { domainUrl: 'reddit.com', category: 'Social Media' },
  { domainUrl: 'twitter.com', category: 'Social Media' },
  { domainUrl: 'x.com', category: 'Social Media' },
  { domainUrl: 'facebook.com', category: 'Social Media' },
  { domainUrl: 'tiktok.com', category: 'Social Media' },
  { domainUrl: 'netflix.com', category: 'Streaming' },
  { domainUrl: 'twitch.tv', category: 'Streaming' }
];

export async function createUserWorkspace(database, userId) {
  await Promise.all([
    database.inventoryItem.createMany({
      data: starterItems.map((item) => ({ ...item, userId }))
    }),
    database.blockList.createMany({
      data: starterBlocklist.map((item) => ({ ...item, userId, isActive: true }))
    })
  ]);
}
