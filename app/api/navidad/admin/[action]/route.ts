import { NextRequest, NextResponse } from 'next/server';
import { navidadStore, splitList } from '@/lib/navidad/store';
import { CATEGORIAS, MODES, PUNTOS, TURNOS, type Resultados } from '@/lib/navidad/config';
import { adminAuth, adminDenied, clean, sameOrigin } from '@/lib/polio/server-utils';
import { getSiteUrl } from '@/lib/site-url';

export const dynamic = 'force-dynamic';

type Ctx = { params: Promise<{ action: string }> };

const CSV_COLS = [
  'seq', 'nombre', 'whatsapp', 'email', 'intereses', 'categorias', 'punto', 'turnos', 'comercio', 'comercio_dir',
  'estado', 'fase_registro', 'utm_source', 'utm_medium', 'utm_campaign', 'ref_code', 'referido_por',
  'consent_at', 'consent_version', 'notas', 'creado',
] as const;

const csvCell = (v: unknown) => {
  let s = v == null ? '' : v instanceof Date ? v.toISOString() : String(v);
  if (/^[=+\-@]/.test(s) && !/^\+\d+$/.test(s)) s = `'${s}`; // evita fórmulas en Excel
  return /[",\n;]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
};

export async function GET(req: NextRequest, { params }: Ctx) {
  const auth = adminAuth(req);
  if (auth !== 'ok') return adminDenied(auth);
  const { action } = await params;
  const store = navidadStore();

  if (action === 'contacts') {
    const [contacts, referrals, mode, resultados, turnoCounts] = await Promise.all([
      store.all(), store.referrals(), store.getMode(), store.getResultados(), store.turnoCounts(),
    ]);
    return NextResponse.json(
      { contacts, referrals, mode, resultados, turnoCounts, puntos: PUNTOS, turnos: TURNOS, categorias: CATEGORIAS, baseUrl: getSiteUrl() },
      { headers: { 'Cache-Control': 'no-store' } },
    );
  }
  if (action === 'contacts.csv') {
    const punto = (id: string | null) => PUNTOS.find((p) => p.id === id)?.nombre ?? '';
    const turnos = (ids: string | null) => splitList(ids).map((id) => TURNOS.find((t) => t.id === id)).filter(Boolean)
      .map((t) => `${t!.nombre} ${t!.cuando}`).join(' | ');
    const rows = (await store.all()).map((c) => CSV_COLS.map((k) =>
      csvCell(k === 'punto' ? punto(c.punto_id) : k === 'turnos' ? turnos(c.turnos) : c[k])).join(','));
    return new Response('﻿' + [CSV_COLS.join(','), ...rows].join('\n'), {
      headers: {
        'Content-Type': 'text/csv; charset=utf-8',
        'Content-Disposition': `attachment; filename="contactos-navidad-${new Date().toISOString().slice(0, 10)}.csv"`,
        'Cache-Control': 'no-store',
      },
    });
  }
  return NextResponse.json({ error: 'No encontrado.' }, { status: 404 });
}

export async function POST(req: NextRequest, { params }: Ctx) {
  const auth = adminAuth(req);
  if (auth !== 'ok') return adminDenied(auth);
  if (!sameOrigin(req)) return NextResponse.json({ error: 'Origen no permitido.' }, { status: 403 });
  const { action } = await params;
  const body = await req.json().catch(() => ({}));
  const store = navidadStore();

  if (action === 'mode' && MODES.includes(body.mode)) {
    await store.setMode(body.mode);
    return NextResponse.json({ ok: true, mode: body.mode });
  }
  if (action === 'estado' && typeof body.id === 'string' && (body.estado === 'activo' || body.estado === 'baja')) {
    await store.setEstado(body.id, body.estado);
    return NextResponse.json({ ok: true });
  }
  if (action === 'notas' && typeof body.id === 'string') {
    await store.setNotas(body.id, clean(body.notas, 500));
    return NextResponse.json({ ok: true });
  }
  if (action === 'resultados') {
    const r: Resultados = {};
    for (const k of ['cajas', 'kilos', 'familias', 'voluntarios'] as const) {
      const n = Number.parseInt(String(body[k] ?? ''), 10);
      if (n > 0) r[k] = n;
    }
    const texto = clean(body.texto, 400);
    if (texto) r.texto = texto;
    await store.setResultados(r);
    return NextResponse.json({ ok: true });
  }
  return NextResponse.json({ error: 'Acción no válida.' }, { status: 400 });
}
