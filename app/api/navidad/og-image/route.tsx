import { ImageResponse } from 'next/og';
import { NextRequest } from 'next/server';
import sharp from 'sharp';
import { navidadStore } from '@/lib/navidad/store';
import { readFile } from 'node:fs/promises';
import path from 'node:path';
import { lugarRecogida, navidadCampaign, navidadDates, type CampaignMode } from '@/lib/navidad/config';

/**
 * Miniatura Open Graph (1200×630) para WhatsApp y redes, con el lenguaje del cartel y de /navidad:
 * pergamino, titular en serif verde bosque y subtítulo en rojo navideño.
 * - Sin parámetros: la de la fase actual (convocatoria / recogida / gracias).
 * - ?ref=CODE: invitación personal («María te invita a ayudar esta Navidad»).
 */
export const runtime = 'nodejs';

const W = 1200;
const H = 630;
const RED = '#9B1C1F';
const GREEN = '#2F4A22';
const INK = '#2E3320';

async function googleFont(family: string, text: string, style = '') {
  const url = `https://fonts.googleapis.com/css2?family=${family}${style}&text=${encodeURIComponent(text)}`;
  const css = await (await fetch(url, { cache: 'force-cache' })).text();
  const src = css.match(/src: url\((.+?)\) format\('(opentype|truetype)'\)/);
  if (!src) throw new Error(`Fuente no disponible: ${family}`);
  return (await fetch(src[1], { cache: 'force-cache' })).arrayBuffer();
}

const asset = async (name: string) =>
  `data:image/png;base64,${(await readFile(path.join(process.cwd(), 'public/navidad', name))).toString('base64')}`;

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
  const line1 = gracias ? 'Gracias,' : 'Recogida solidaria';
  const line2 = gracias ? 'Pamplona.' : 'Esta Navidad, cada gesto cuenta';
  const badge = inviter ? `${inviter} te invita a sumarte` : null;
  const info = gracias
    ? 'MIRA LOS RESULTADOS'
    : `HASTA EL ${navidadDates.endLabel.toUpperCase()}  ·  ${lugarRecogida.calle.toUpperCase()}  ·  MÁX. ${navidadCampaign.maxValue}`;
  const brand = 'ROTARACT PAMPLONA · LA GOTA DE LECHE PAMPLONA';

  const [serif, serifItalic, sans, rotaract, gota] = await Promise.all([
    googleFont('Cormorant+Garamond:wght@600', line1),
    googleFont('Cormorant+Garamond:ital,wght@1,500', line2 + (badge ?? '')),
    googleFont('Inter:wght@600', info + brand),
    asset('logo-rotaract.png'),
    asset('logo-gota.png'),
  ]);

  const png = new ImageResponse(
    (
      <div style={{ width: '100%', height: '100%', display: 'flex', position: 'relative', fontFamily: 'Inter', color: INK,
        background: 'radial-gradient(circle at 50% 0%, #FFF8E6 0%, #F5E9CF 55%, #EBD8B0 100%)' }}>

        <div style={{ position: 'absolute', left: 0, right: 0, top: 54, display: 'flex', justifyContent: 'center', alignItems: 'center', gap: 36 }}>
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={rotaract} alt="" height={78} style={{ height: 78 }} />
          <div style={{ display: 'flex', width: 2, height: 70, background: RED, opacity: 0.4 }} />
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={gota} alt="" height={104} style={{ height: 104 }} />
        </div>

        <div style={{ position: 'absolute', left: 60, right: 60, top: 200, display: 'flex', flexDirection: 'column', alignItems: 'center' }}>
          {badge && (
            <div style={{ display: 'flex', fontFamily: 'Cormorant Italic', fontSize: 34, color: RED, marginBottom: 6 }}>{badge}</div>
          )}
          <div style={{ display: 'flex', fontFamily: 'Cormorant', fontSize: 132, lineHeight: 1, color: GREEN, letterSpacing: -1, whiteSpace: 'nowrap' }}>{line1}</div>
          <div style={{ display: 'flex', fontFamily: 'Cormorant Italic', fontSize: gracias ? 96 : 66, lineHeight: 1.2, marginTop: 10, color: RED, whiteSpace: 'nowrap' }}>{line2}</div>
          <div style={{ display: 'flex', marginTop: 34, fontSize: 21, fontWeight: 600, letterSpacing: 2, color: INK, opacity: 0.8 }}>{info}</div>
        </div>

        <div style={{ position: 'absolute', left: 0, right: 0, bottom: 44, display: 'flex', justifyContent: 'center', fontSize: 15, fontWeight: 600, letterSpacing: 2, color: INK, opacity: 0.5 }}>{brand}</div>
      </div>
    ),
    {
      width: W, height: H,
      fonts: [
        { name: 'Cormorant', data: serif, style: 'normal', weight: 600 },
        { name: 'Cormorant Italic', data: serifItalic, style: 'normal', weight: 500 },
        { name: 'Inter', data: sans, style: 'normal', weight: 600 },
      ],
    },
  );

  // JPG: WhatsApp puede omitir miniaturas de más de 300 KB.
  const jpg = await sharp(Buffer.from(await png.arrayBuffer())).jpeg({ quality: 86, mozjpeg: true }).toBuffer();
  return new Response(new Uint8Array(jpg), {
    headers: { 'Content-Type': 'image/jpeg', 'Cache-Control': 'public, max-age=3600, s-maxage=86400, stale-while-revalidate=604800' },
  });
}
