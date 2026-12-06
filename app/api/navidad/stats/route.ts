import { NextResponse } from 'next/server';
import { navidadStore } from '@/lib/navidad/store';

export const dynamic = 'force-dynamic';

export async function GET() {
  try {
    const store = navidadStore();
    const [count, mode, turnos] = await Promise.all([store.count(), store.getMode(), store.turnoCounts()]);
    return NextResponse.json({ count, mode, turnos }, { headers: { 'Cache-Control': 'public, s-maxage=30, stale-while-revalidate=60' } });
  } catch {
    return NextResponse.json({ count: 0, mode: 'convocatoria', turnos: {} }, { status: 503 });
  }
}
