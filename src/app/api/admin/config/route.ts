import { NextResponse } from 'next/server';
import { eq } from 'drizzle-orm';
import { db } from '@/db';
import { setting } from '@/db/schema';
import { verifyAdminToken, bearerFromRequest } from '@/lib/adminAuth';
import { validateMarkets, MarketOverrides } from '@/config/markets';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

const KEY = 'markets';

// Public read: the whole app fetches this on load so everyone sees the saved
// pricing. Degrades to empty (= built-in defaults) if the DB is unreachable.
export async function GET() {
  try {
    const [row] = await db.select().from(setting).where(eq(setting.key, KEY)).limit(1);
    return NextResponse.json({ markets: (row?.value as MarketOverrides) ?? {} });
  } catch {
    return NextResponse.json({ markets: {}, unavailable: true });
  }
}

// Passcode-protected write (token issued by /api/admin/login).
export async function POST(req: Request) {
  if (!verifyAdminToken(bearerFromRequest(req))) {
    return NextResponse.json({ ok: false, error: 'Unauthorized' }, { status: 401 });
  }

  let markets: unknown;
  try {
    const body = await req.json();
    markets = body?.markets;
  } catch {
    return NextResponse.json({ ok: false, error: 'Invalid JSON body' }, { status: 400 });
  }

  // {} is allowed and means "use defaults" (reset).
  const err = validateMarkets(markets);
  if (err) return NextResponse.json({ ok: false, error: err }, { status: 400 });

  try {
    await db
      .insert(setting)
      .values({ key: KEY, value: markets })
      .onConflictDoUpdate({ target: setting.key, set: { value: markets, updatedAt: new Date() } });
    return NextResponse.json({ ok: true });
  } catch {
    return NextResponse.json(
      { ok: false, error: 'Database unavailable, is DATABASE_URL set and the schema in place?' },
      { status: 503 }
    );
  }
}
