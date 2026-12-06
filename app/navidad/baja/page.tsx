import type { Metadata } from 'next';
import { UnsubscribeButton } from './UnsubscribeButton';

export const metadata: Metadata = {
  title: { absolute: 'Darse de baja · Navidad Solidaria 2026' },
  robots: { index: false },
};

type Props = { searchParams: Promise<{ t?: string }> };

export default async function NavidadUnsubscribePage({ searchParams }: Props) {
  const { t } = await searchParams;
  return (
    <main className="grid min-h-screen place-items-center px-5">
      <div className="w-full max-w-md rounded-[28px] border border-white/10 bg-white/[0.04] p-8 text-center">
        <h1 className="font-display text-4xl text-white">Darse de baja</h1>
        <p className="mt-3 text-white/65">Dejarás de recibir mensajes de la Navidad Solidaria 2026.</p>
        <UnsubscribeButton token={t ?? ''} />
      </div>
    </main>
  );
}
