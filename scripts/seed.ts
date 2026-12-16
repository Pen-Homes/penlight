import { config as loadEnv } from 'dotenv';

// Seeds the Setting table with the current markets.ts defaults under key "markets", so the
// DB-backed config starts from a known-good baseline. Run with: npm run db:seed
loadEnv({ path: '.env.local' });
loadEnv();

async function main() {
  // Imported after the env is loaded: the client reads DATABASE_URL when the module loads.
  const { db } = await import('../src/db');
  const { setting } = await import('../src/db/schema');
  const { MARKETS } = await import('../src/config/markets');
  await db
    .insert(setting)
    .values({ key: 'markets', value: MARKETS })
    .onConflictDoUpdate({ target: setting.key, set: { value: MARKETS, updatedAt: new Date() } });
  console.log('✓ Seeded "markets" config from src/config/markets.ts');
  process.exit(0);
}

main().catch((e) => {
  console.error('Seed failed:', e);
  process.exit(1);
});
