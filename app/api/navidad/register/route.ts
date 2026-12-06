import { NextRequest, NextResponse } from 'next/server';
import { navidadStore, splitList } from '@/lib/navidad/store';
import { CATEGORIAS, INTERESTS, PUNTOS, TURNOS, mapsUrl } from '@/lib/navidad/config';
import { clean, clientIp, hashIp, normalizePhone, rateLimited } from '@/lib/polio/server-utils';

export const dynamic = 'force-dynamic';

const VALID_INTERESTS = new Set<string>(INTERESTS.map((i) => i.id));
const VALID_CATS = new Set<string>(CATEGORIAS.map((c) => c.id));
const list = (v: unknown, valid: Set<string>) =>
  Array.isArray(v) ? [...new Set(v.map(String))].filter((x) => valid.has(x)) : [];

export async function POST(req: NextRequest) {
  let data: Record<string, unknown>;
  try { data = await req.json(); } catch { return NextResponse.json({ error: 'Solicitud no válida.' }, { status: 400 }); }

  // Honeypot y trampa de tiempo: respondemos como si todo fuera bien.
  const loadedAt = Number(data.formLoadedAt);
  if (data.website || (loadedAt && Date.now() - loadedAt < 2500)) {
    return NextResponse.json({ ok: true, ref: null, nombre: '', intereses: [], punto: null, turnos: [] });
  }

  const ip = clientIp(req);
  if (rateLimited(ip)) return NextResponse.json({ error: 'Demasiados intentos. Prueba en unos minutos.' }, { status: 429 });

  try {
    const store = navidadStore();
    if ((await store.getMode()) === 'gracias') {
      return NextResponse.json({ error: 'La recogida ya ha terminado. ¡Gracias!' }, { status: 409 });
    }

    const errors: Record<string, string> = {};
    const nombre = clean(data.nombre, 80);
    const whatsapp = normalizePhone(data.whatsapp);
    const email = clean(data.email, 120);
    const intereses = list(data.intereses, VALID_INTERESTS);
    if (!nombre || nombre.length < 2) errors.nombre = 'Escribe tu nombre.';
    if (!whatsapp) errors.whatsapp = 'Escribe un móvil válido, por ejemplo 612 345 678 o +34 612 345 678.';
    if (email && !/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(email)) errors.email = 'Revisa el correo.';
    if (!intereses.length) errors.intereses = 'Elige al menos una forma de ayudar.';

    const existing = whatsapp ? await store.byWhatsapp(whatsapp) : null;

    // Donar: un punto abierto (o el que ya tenía elegido).
    let categorias: string[] = [];
    let puntoId: string | null = null;
    if (intereses.includes('donar')) {
      categorias = list(data.categorias, VALID_CATS);
      const p = PUNTOS.find((x) => x.id === data.punto_id);
      if (!p) errors.punto_id = 'Elige el punto donde llevarás tu donación.';
      else if (p.estado !== 'abierto' && existing?.punto_id !== p.id) errors.punto_id = 'Ese punto ya no admite donaciones. Elige otro.';
      else puntoId = p.id;
    }

    // Voluntariado: turnos activos con plazas (o en los que ya estuviera).
    let turnos: string[] = [];
    if (intereses.includes('voluntariado')) {
      const asked = Array.isArray(data.turnos) ? [...new Set(data.turnos.map(String))] : [];
      const counts = await store.turnoCounts();
      const mine = new Set(splitList(existing?.turnos));
      const full: string[] = [];
      for (const id of asked) {
        const t = TURNOS.find((x) => x.id === id && x.activo);
        if (!t) continue;
        if ((counts[id] ?? 0) >= t.plazas && !mine.has(id)) full.push(t.cuando);
        else turnos.push(id);
      }
      if (full.length) errors.turnos = `Se acaba de completar: ${full.join(', ')}. Elige otro turno.`;
      else if (!turnos.length) errors.turnos = 'Elige al menos un turno.';
    }

    // Ser punto de recogida (comercios).
    let comercio: string | null = null, comercioDir: string | null = null;
    if (intereses.includes('punto')) {
      comercio = clean(data.comercio, 100);
      comercioDir = clean(data.comercio_dir, 160);
      if (!comercio) errors.comercio = 'Escribe el nombre del comercio o entidad.';
      if (!comercioDir) errors.comercio_dir = 'Escribe la dirección.';
    }

    if (data.consent !== true) errors.consent = 'Necesitamos tu permiso para escribirte.';
    if (Object.keys(errors).length) return NextResponse.json({ error: 'Revisa los campos marcados.', errors }, { status: 422 });

    const c = await store.upsert({
      nombre: nombre!, whatsapp: whatsapp!, email, intereses, categorias, punto_id: puntoId, turnos,
      comercio, comercio_dir: comercioDir,
      utm_source: clean(data.utm_source, 60), utm_medium: clean(data.utm_medium, 60),
      utm_campaign: clean(data.utm_campaign, 60), ref: clean(data.ref, 12), ipHash: hashIp(ip),
    });
    const p = PUNTOS.find((x) => x.id === c.punto_id);
    return NextResponse.json({
      ok: true, created: c.created, ref: c.ref_code, nombre: c.nombre.split(' ')[0], count: await store.count(),
      intereses: splitList(c.intereses),
      punto: p ? { nombre: p.nombre, direccion: p.direccion, horario: p.horario, maps: mapsUrl(p.direccion) } : null,
      turnos: splitList(c.turnos).map((id) => TURNOS.find((t) => t.id === id)).filter(Boolean).map((t) => `${t!.nombre} · ${t!.cuando}`),
    }, { status: c.created ? 201 : 200 });
  } catch (err) {
    console.error('[navidad/register]', err);
    return NextResponse.json({ error: 'No hemos podido guardar tu registro. Inténtalo en un momento.' }, { status: 500 });
  }
}
