import type { Metadata, Viewport } from 'next';
import { NavidadLanding } from '@/components/navidad/NavidadLanding';
import { navidadStore } from '@/lib/navidad/store';
import { navidadCampaign, navidadDates, lugarRecogida, type CampaignMode, type Resultados } from '@/lib/navidad/config';
import { getSiteUrl } from '@/lib/site-url';

export const dynamic = 'force-dynamic';

export const viewport: Viewport = { themeColor: '#F5E9CF', colorScheme: 'light' };

type Props = { searchParams: Promise<Record<string, string | string[] | undefined>> };

async function campaignState(): Promise<{ mode: CampaignMode; count: number; turnoCounts: Record<string, number>; resultados: Resultados }> {
  try {
    const store = navidadStore();
    const [mode, count, turnoCounts, resultados] = await Promise.all([store.getMode(), store.count(), store.turnoCounts(), store.getResultados()]);
    return { mode, count, turnoCounts, resultados };
  } catch (err) {
    console.error('[navidad] sin base de datos', err);
    return { mode: 'convocatoria', count: 0, turnoCounts: {}, resultados: {} };
  }
}

/** Nombre de pila de quien invita (?ref=), solo si su registro sigue activo. */
async function inviterName(ref: string | null): Promise<string | null> {
  if (!ref) return null;
  try {
    const c = await navidadStore().byRef(ref);
    return c?.estado === 'activo' ? c.nombre.trim().split(/\s+/)[0] : null;
  } catch { return null; }
}

const refParam = (v: string | string[] | undefined) => (typeof v === 'string' ? v.slice(0, 12) : null);

export async function generateMetadata({ searchParams }: Props): Promise<Metadata> {
  const sp = await searchParams;
  const ref = refParam(sp.ref);
  const [{ mode }, inviter] = await Promise.all([campaignState(), inviterName(ref)]);

  const title = inviter
    ? `${inviter} te invita · Recogida solidaria con La Gota de Leche Pamplona`
    : mode === 'gracias'
      ? 'Gracias, Pamplona · Navidad Solidaria 2026'
      : `Recogida solidaria · Esta Navidad, cada gesto cuenta · ${navidadDates.rangeLabel}`;
  const description = mode === 'gracias'
    ? 'Mira todo lo que hemos entregado juntos a La Gota de Leche Pamplona.'
    : `Dona pañales, champú, peines, perfumes o productos para el hogar (máx. 25 €) para La Gota de Leche Pamplona. Hasta el 23 de diciembre en ${lugarRecogida.calle}, Pamplona.`;
  // La URL cambia con la fase y el referido: WhatsApp cachea la miniatura por URL.
  const image = `/api/navidad/og-image?${new URLSearchParams({ ...(inviter && ref ? { ref } : { m: mode }), v: navidadCampaign.ogVersion })}`;
  const url = inviter && ref ? `/navidad?ref=${encodeURIComponent(ref)}` : '/navidad';

  return {
    title: { absolute: title },
    description,
    alternates: { canonical: '/navidad' },
    openGraph: {
      type: 'website', locale: 'es_ES', siteName: 'Rotaract Horizon Pamplona', title, description, url,
      images: [{ url: image, type: 'image/jpeg', width: 1200, height: 630, alt: `Navidad Solidaria · ${navidadDates.longLabel} en Pamplona` }],
    },
    twitter: { card: 'summary_large_image', title, description, images: [image] },
  };
}

export default async function NavidadPage({ searchParams }: Props) {
  const sp = await searchParams;
  const [state, inviter] = await Promise.all([campaignState(), inviterName(refParam(sp.ref))]);
  return <NavidadLanding {...state} inviter={inviter} siteUrl={getSiteUrl()} />;
}
