import { PrismaClient } from '@prisma/client';

const db = new PrismaClient();

async function main() {
  console.log('🌱 Seeding TradingOS database...');

  // Create demo user
  const user = await db.user.upsert({
    where: { email: 'demo@tradingos.com' },
    update: {},
    create: {
      email: 'demo@tradingos.com',
      name: 'Demo Trader',
      role: 'USER',
      subscriptionTier: 'PRO',
      preferences: {
        create: {
          defaultCurrency: 'USD',
          defaultRiskPercent: 1,
          defaultAccountSize: 10000,
          timezone: 'America/New_York',
          theme: 'dark',
        },
      },
      traderProfile: {
        create: {
          tradingStyle: ['Day Trading', 'Swing Trading'],
          experience: 'INTERMEDIATE',
          primaryMarkets: ['FOREX', 'FUTURES'],
          primaryTimeframes: ['1h', '4h', '1d'],
        },
      },
    },
  });

  console.log(`✅ Created user: ${user.email}`);

  // Create demo strategy
  const strategy = await db.strategy.upsert({
    where: { id: 'demo-strategy-1' },
    update: {},
    create: {
      id: 'demo-strategy-1',
      userId: user.id,
      name: 'ICT London Breakout',
      description: 'Fade the London open liquidity sweep into New York session.',
      assetClasses: ['FOREX', 'FUTURES'],
      timeframes: ['15m', '1h'],
      rules: [
        'Wait for London open (3am EST)',
        'Identify previous high/low liquidity',
        'Wait for sweep and displacement',
        'Enter on FVG or OB in direction of bias',
        'Risk max 1% per trade',
        'Target 2R minimum',
      ],
      isActive: true,
    },
  });

  console.log(`✅ Created strategy: ${strategy.name}`);
  console.log('✅ Seed complete.');
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(async () => {
    await db.$disconnect();
  });
