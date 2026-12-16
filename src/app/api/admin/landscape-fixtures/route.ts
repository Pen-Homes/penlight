import { NextResponse } from 'next/server';
import { eq } from 'drizzle-orm';
import { db } from '@/db';
import { setting } from '@/db/schema';
import { verifyAdminToken, bearerFromRequest } from '@/lib/adminAuth';
import { validateLandscapeFixtures } from '@/lib/landscape/fixtures';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

const KEY = 'landscapeFixtures';

// Public read: the landscape estimator fetches the effective outdoor catalogue
// on load. Degrades to empty (= built-in defaults) if the DB is unreachable.
export async function GET() {
  try {
    const [row] = await db.select().from(setting).where(eq(setting.key, KEY)).limit(1);
    return NextResponse.json({ fixtures: row?.value ?? { items: [] } });
  } catch {
    return NextResponse.json({ fixtures: { items: [] }, unavailable: true });
  }
}

// Passcode-protected write (token issued by /api/admin/login).
export async function POST(req: Request) {
  if (!verifyAdminToken(bearerFromRequest(req))) {
    return NextResponse.json({ ok: false, error: 'Unauthorized' }, { status: 401 });
  }

  let fixtures: unknown;
  try {
    const body = await req.json();
    fixtures = body?.fixtures;
  } catch {
    return NextResponse.json({ ok: false, error: 'Invalid JSON body' }, { status: 400 });
  }

  // { items: [] } is allowed and means "use built-in defaults" (reset).
  const err = validateLandscapeFixtures(fixtures);
  if (err) return NextResponse.json({ ok: false, error: err }, { status: 400 });

  try {
    await db
      .insert(setting)
      .values({ key: KEY, value: fixtures })
      .onConflictDoUpdate({ target: setting.key, set: { value: fixtures, updatedAt: new Date() } });
    return NextResponse.json({ ok: true });
  } catch {
    return NextResponse.json(
      { ok: false, error: 'Database unavailable, is DATABASE_URL set and the schema in place?' },
      { status: 503 }
    );
  }
}
