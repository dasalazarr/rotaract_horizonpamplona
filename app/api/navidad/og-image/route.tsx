import { ImageResponse } from 'next/og';
import { NextRequest } from 'next/server';
import sharp from 'sharp';
import { navidadStore } from '@/lib/navidad/store';
import { PUNTOS, navidadDates, type CampaignMode } from '@/lib/navidad/config';

/**
 * Miniatura Open Graph (1200×630) para WhatsApp y redes, con el mismo lenguaje que el hero de /navidad:
 * noche verde, luces doradas desenfocadas y titular en serif.
 * - Sin parámetros: la de la fase actual (convocatoria / recogida / gracias).
 * - ?ref=CODE: invitación personal («María te invita a ayudar esta Navidad»).
 */
export const runtime = 'nodejs';

const W = 1200;
const H = 630;
const GOLD = '#E9B44C';

async function googleFont(family: string, text: string, style = '') {
  const url = `https://fonts.googleapis.com/css2?family=${family}${style}&text=${encodeURIComponent(text)}`;
  const css = await (await fetch(url, { cache: 'force-cache' })).text();
  const src = css.match(/src: url\((.+?)\) format\('(opentype|truetype)'\)/);
  if (!src) throw new Error(`Fuente no disponible: ${family}`);
  return (await fetch(src[1], { cache: 'force-cache' })).arrayBuffer();
}

// Luces fijas (pseudoaleatorias pero estables) para que la imagen sea siempre la misma.
const LIGHTS = Array.from({ length: 46 }, (_, i) => {
  const r = (n: number) => { const x = Math.sin(i * 97.13 + n * 13.7) * 10000; return x - Math.floor(x); };
  const depth = r(1);
  return { x: 520 + r(2) * 700, y: r(3) * H, s: 6 + depth * depth * 46, a: 0.12 + depth * 0.5, green: r(4) > 0.85 };
});

function Dot() {
  return <div style={{ width: 4, height: 4, borderRadius: 9999, background: 'rgba(255,255,255,0.4)', display: 'flex' }} />;
}

export async function GET(req: NextRequest) {
  const ref = req.nextUrl.searchParams.get('ref')?.slice(0, 12) ?? null;
  let mode: CampaignMode = 'convocatoria';
  let inviter: string | null = null;
  try {
    const store = navidadStore();
    mode = await store.getMode();
    if (ref) {
      const c = await store.byRef(ref);
      if (c && c.estado === 'activo') inviter = c.nombre.trim().split(/\s+/)[0].slice(0, 18);
    }
  } catch { /* sin base de datos: miniatura genérica */ }

  const gracias = mode === 'gracias' && !inviter;
  const line1 = gracias ? 'Gracias,' : 'Esta Navidad,';
  const line2a = gracias ? '' : 'con una';
  const line2b = gracias ? 'Pamplona.' : 'gota de leche.';
  const kicker = 'NAVIDAD SOLIDARIA · FUNDACIÓN GOTA DE LECHE';
  const badge = inviter ? `${inviter} te invita a ayudar esta Navidad` : null;
  const abiertos = PUNTOS.filter((p) => p.estado === 'abierto').length || PUNTOS.length;
  const infoParts = gracias
    ? ['MIRA LOS RESULTADOS']
    : [navidadDates.longLabel.toUpperCase(), `${abiertos} PUNTOS EN PAMPLONA`, 'SOLO PRODUCTOS NUEVOS'];
  const brand = 'ROTARACT HORIZON PAMPLONA';
  const hashtag = '#NavidadGotaDeLeche';

  const [serif, serifItalic, sans] = await Promise.all([
    googleFont('Instrument+Serif', line1 + line2a),
    googleFont('Instrument+Serif', line2b, ':ital@1'),
    googleFont('Inter:wght@500;600', kicker + infoParts.join('') + (badge ?? '') + brand + hashtag),
  ]);

  const png = new ImageResponse(
    (
      <div style={{ width: '100%', height: '100%', display: 'flex', position: 'relative', fontFamily: 'Inter', color: '#FFFFFF',
        background: 'radial-gradient(circle at 78% 22%, #1A4D35 0%, #0A2017 42%, #050B08 78%)' }}>
        {LIGHTS.map((l, i) => (
          <div key={i} style={{
            position: 'absolute', left: l.x - l.s, top: l.y - l.s, width: l.s * 2, height: l.s * 2, borderRadius: 9999, display: 'flex',
            background: `radial-gradient(circle, ${l.green ? `rgba(120,190,150,${l.a})` : `rgba(242,196,104,${l.a})`} 0%, rgba(0,0,0,0) 70%)`,
          }} />
        ))}
        <div style={{ position: 'absolute', inset: 0, display: 'flex', background: 'linear-gradient(90deg, rgba(5,11,8,0.85) 0%, rgba(5,11,8,0.35) 55%, rgba(5,11,8,0) 100%)' }} />

        <div style={{ position: 'absolute', left: 64, top: 56, display: 'flex', alignItems: 'center', gap: 12 }}>
          <div style={{ width: 9, height: 9, borderRadius: 9999, background: GOLD, display: 'flex' }} />
          <div style={{ fontSize: 20, fontWeight: 600, letterSpacing: 3, color: 'rgba(255,255,255,0.9)', display: 'flex' }}>{kicker}</div>
        </div>

        <div style={{ position: 'absolute', left: 64, right: 64, bottom: 78, display: 'flex', flexDirection: 'column' }}>
          {badge && (
            <div style={{ display: 'flex', alignSelf: 'flex-start', alignItems: 'center', gap: 12, marginBottom: 28, padding: '10px 22px 10px 12px', borderRadius: 9999, background: 'rgba(255,255,255,0.14)' }}>
              <div style={{ display: 'flex', width: 32, height: 32, borderRadius: 9999, background: GOLD, color: '#000', fontSize: 18, fontWeight: 600, alignItems: 'center', justifyContent: 'center' }}>{inviter![0]}</div>
              <div style={{ display: 'flex', fontSize: 24 }}>{badge}</div>
            </div>
          )}
          <div style={{ display: 'flex', fontFamily: 'Instrument Serif', fontSize: 100, lineHeight: 1, letterSpacing: -1.5, whiteSpace: 'nowrap' }}>{line1}</div>
          <div style={{ display: 'flex', fontSize: 100, lineHeight: 1.05, letterSpacing: -1.5, whiteSpace: 'nowrap' }}>
            {line2a && <span style={{ fontFamily: 'Instrument Serif', marginRight: '0.16em' }}>{line2a}</span>}
            <span style={{ fontFamily: 'Instrument Serif Italic', color: GOLD }}>{line2b}</span>
          </div>
          <div style={{ display: 'flex', alignItems: 'center', gap: 14, marginTop: 30, fontSize: 21, fontWeight: 500, letterSpacing: 1, color: 'rgba(255,255,255,0.78)' }}>
            {infoParts.map((p, i) => (
              <div key={p} style={{ display: 'flex', alignItems: 'center', gap: 14 }}>
                {i > 0 && <Dot />}
                <div style={{ display: 'flex' }}>{p}</div>
              </div>
            ))}
          </div>
        </div>

        <div style={{ position: 'absolute', left: 64, right: 64, bottom: 30, display: 'flex', alignItems: 'center', justifyContent: 'space-between', fontSize: 16, fontWeight: 600, color: 'rgba(255,255,255,0.45)' }}>
          <div style={{ display: 'flex', letterSpacing: 2 }}>{brand}</div>
          <div style={{ display: 'flex', letterSpacing: 1 }}>{hashtag}</div>
        </div>
      </div>
    ),
    {
      width: W, height: H,
      fonts: [
        { name: 'Instrument Serif', data: serif, style: 'normal', weight: 400 },
        { name: 'Instrument Serif Italic', data: serifItalic, style: 'normal', weight: 400 },
        { name: 'Inter', data: sans, style: 'normal', weight: 500 },
      ],
    },
  );

  // JPG: WhatsApp puede omitir miniaturas de más de 300 KB.
  const jpg = await sharp(Buffer.from(await png.arrayBuffer())).jpeg({ quality: 86, mozjpeg: true }).toBuffer();
  return new Response(new Uint8Array(jpg), {
    headers: { 'Content-Type': 'image/jpeg', 'Cache-Control': 'public, max-age=3600, s-maxage=86400, stale-while-revalidate=604800' },
  });
}
