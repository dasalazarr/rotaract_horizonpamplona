'use client';

import { useEffect, useState } from 'react';
import Image from 'next/image';
import Link from 'next/link';
import { ArrowUpRight, CalendarDays, Coins, MapPin, MessageCircle, Plus } from 'lucide-react';
import { CountUp, Reveal } from '@/components/polio/shared';
import {
  CATEGORIAS, contactLink, lugarRecogida, mapsUrl, navidadCampaign, navidadDates,
  type CampaignMode, type Resultados,
} from '@/lib/navidad/config';
import { body, display } from './fonts';
import { Holly } from './Holly';
import { shareUrl, waLink } from './shared';

const ALMACEN = [
  {
    src: '/navidad/almacen-equipo.jpg',
    alt: 'Voluntarios de Rotaract y de La Gota de Leche sonriendo delante de estanterías llenas de pañales y botes de leche infantil.',
    caption: 'Rotaract y el equipo de La Gota de Leche, en el almacén.',
  },
  {
    src: '/navidad/almacen-nave.jpg',
    alt: 'Interior del almacén: cajas de leche apiladas, carros de compra y palés listos para repartir.',
    caption: 'Así se prepara cada reparto.',
  },
  {
    src: '/navidad/almacen-estanteria.jpg',
    alt: 'Rincón del almacén con cajas de pañales, cajas de fruta y carritos de bebé plegados.',
    caption: 'Cajas de pañales esperando a una familia.',
  },
];

const FAQ = [
  ['¿Qué puedo donar?', 'Pañales, champú infantil, champú para adultos, peines, perfumes y productos para el hogar (limpieza, higiene, etc.). Y cualquier otro producto de primera necesidad.'],
  ['¿Hay un límite de valor?', `Sí. El valor máximo de los productos es de ${navidadCampaign.maxValue}.`],
  ['¿Hasta cuándo puedo llevarlo?', `La fecha límite es el ${navidadDates.endLabel}.`],
  ['¿Dónde se entrega?', `En ${lugarRecogida.calle}, ${lugarRecogida.cp}.`],
  ['¿Y si no puedo acercarme?', 'Escríbenos y buscamos una solución. Cada gesto cuenta, también el de difundir la campaña.'],
  ['¿Hace falta ser de Rotaract?', 'No. La recogida está abierta a todo el mundo.'],
  ['¿Qué haréis con mis datos?', 'No pedimos ningún dato para donar. Si nos escribes, solo los usamos para responderte. Más detalle en la política de privacidad.'],
] as const;

/* --------------------------------- hooks ---------------------------------- */

/** Cuenta atrás hasta el cierre de la recogida. */
function useCountdown() {
  const end = Date.parse(navidadDates.end);
  const [now, setNow] = useState<number | null>(null);
  useEffect(() => {
    let id: ReturnType<typeof setTimeout>;
    const tick = () => { setNow(Date.now()); id = setTimeout(tick, 1000 - (Date.now() % 1000)); };
    tick();
    return () => clearTimeout(id);
  }, []);
  if (now === null) return { done: false, d: '--', h: '--', m: '--', s: '--' };
  const ms = Math.max(0, end - now);
  const s = Math.floor(ms / 1000);
  const p = (n: number) => String(n).padStart(2, '0');
  return { done: ms === 0, d: p(Math.floor(s / 86400)), h: p(Math.floor(s / 3600) % 24), m: p(Math.floor(s / 60) % 60), s: p(s % 60) };
}

/* ------------------------------- primitivas ------------------------------- */

const RED = 'text-[var(--nv-red)]';

function Heading({ children, className = '' }: { children: React.ReactNode; className?: string }) {
  return <h2 className={`nv-display text-[38px] font-semibold italic leading-[1.05] text-[var(--nv-green)] sm:text-[52px] ${className}`}>{children}</h2>;
}

/** Línea con estrella del cartel. */
function Rule({ className = '' }: { className?: string }) {
  return (
    <div className={`flex items-center justify-center gap-3 ${className}`} aria-hidden="true">
      <span className="h-px w-16 bg-[var(--nv-red)]/50 sm:w-28" />
      <span className="text-[16px] text-[var(--nv-gold)]">★</span>
      <span className="h-px w-16 bg-[var(--nv-red)]/50 sm:w-28" />
    </div>
  );
}

function Button({ href, children, external = false, variant = 'solid', className = '', onClick }: {
  href: string; children: React.ReactNode; external?: boolean; variant?: 'solid' | 'line'; className?: string; onClick?: (e: React.MouseEvent<HTMLAnchorElement>) => void;
}) {
  const style = variant === 'solid'
    ? 'bg-[var(--nv-red)] text-[#FBF3DF] hover:bg-[#7F1417]'
    : 'border border-[var(--nv-red)]/60 text-[var(--nv-red)] hover:bg-[var(--nv-red)]/10';
  return (
    <a href={href} onClick={onClick} {...(external ? { target: '_blank', rel: 'noopener noreferrer' } : {})}
      className={`inline-flex min-h-12 items-center justify-center gap-2 rounded-full px-7 text-[15px] font-semibold transition ${style} ${className}`}>
      {children}
    </a>
  );
}

function TextLink({ href, children, external = false }: { href: string; children: React.ReactNode; external?: boolean }) {
  return (
    <a href={href} {...(external ? { target: '_blank', rel: 'noopener noreferrer' } : {})}
      className={`group inline-flex items-center gap-1.5 border-b border-[var(--nv-red)]/40 pb-0.5 text-[14px] font-medium ${RED} transition hover:border-[var(--nv-red)]`}>
      {children}
      <ArrowUpRight className="size-3.5 transition group-hover:-translate-y-0.5 group-hover:translate-x-0.5" />
    </a>
  );
}

/** Logos tomados del cartel; el multiply los funde con el pergamino. */
function Logos({ size = 'sm' }: { size?: 'sm' | 'lg' }) {
  const lg = size === 'lg';
  return (
    <span className={`inline-flex items-center ${lg ? 'gap-6 sm:gap-10' : 'gap-3 sm:gap-4'}`}>
      <Image src="/navidad/logo-rotaract.png" alt="Rotaract Pamplona" width={365} height={180} className={`w-auto ${lg ? 'h-14 sm:h-20' : 'h-8 sm:h-10'}`} />
      <span className={`w-px bg-[var(--nv-red)]/40 ${lg ? 'h-14 sm:h-20' : 'h-8 sm:h-10'}`} aria-hidden="true" />
      <Image src="/navidad/logo-gota.png" alt="La Gota de Leche Pamplona, asociación benéfica" width={138} height={182} className={`w-auto ${lg ? 'h-20 sm:h-28' : 'h-10 sm:h-12'}`} />
    </span>
  );
}

function Fact({ icon, label, children }: { icon: React.ReactNode; label: string; children: React.ReactNode }) {
  return (
    <div className="flex items-start gap-4">
      <span className="mt-1 text-[var(--nv-red)]">{icon}</span>
      <div>
        <p className={`nv-display text-[22px] font-semibold leading-tight ${RED}`}>{label}</p>
        <div className="mt-1 text-[17px] leading-snug text-[var(--nv-ink)]">{children}</div>
      </div>
    </div>
  );
}

/* --------------------------------- página --------------------------------- */

interface Props { mode: CampaignMode; inviter: string | null; resultados: Resultados; siteUrl: string }

export function NavidadLanding({ mode, inviter, resultados, siteUrl }: Props) {
  const [scrolled, setScrolled] = useState(false);
  const [dockHidden, setDockHidden] = useState(false);
  const cd = useCountdown();
  const gracias = mode === 'gracias';
  const maps = mapsUrl(lugarRecogida.direccion);
  const gcal = `https://calendar.google.com/calendar/render?action=TEMPLATE&text=${encodeURIComponent(`Último día · Recogida solidaria · ${navidadCampaign.partner}`)}&dates=20261223/20261224&location=${encodeURIComponent(lugarRecogida.direccion)}&details=${encodeURIComponent(`Más información: ${siteUrl}/navidad`)}`;

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 24);
    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  // Botón fijo en móvil: se oculta cuando el bloque del punto de recogida está a la vista.
  useEffect(() => {
    const el = document.getElementById('punto');
    if (!el) return;
    const io = new IntersectionObserver(([e]) => setDockHidden(e.isIntersecting), { threshold: 0.2 });
    io.observe(el);
    return () => io.disconnect();
  }, []);

  return (
    <div className={`nv ${display.variable} ${body.variable} min-h-screen selection:bg-[var(--nv-red)]/25`}>
      {/* ------------------------------ NAV ------------------------------ */}
      <header className={`fixed inset-x-0 top-0 z-50 transition-all duration-500 ${scrolled ? 'border-b border-[var(--nv-red)]/20 bg-[var(--nv-paper)]/90 backdrop-blur-md' : 'border-b border-transparent'}`}>
        <nav aria-label="Campaña" className="mx-auto flex h-16 max-w-[1200px] items-center justify-between gap-6 px-5 sm:h-[72px] sm:px-8">
          <Link href="/navidad" aria-label="Recogida solidaria, inicio"><Logos /></Link>
          {!gracias && (
            <div className="hidden items-center gap-7 text-[14px] md:flex">
              <a href="#donar" className="text-[var(--nv-ink)]/75 hover:text-[var(--nv-red)]">Qué donar</a>
              <a href="#punto" className="text-[var(--nv-ink)]/75 hover:text-[var(--nv-red)]">Dónde</a>
              <a href="#preguntas" className="text-[var(--nv-ink)]/75 hover:text-[var(--nv-red)]">Preguntas</a>
              <Button href={maps} external className="!min-h-10 !px-5 !text-[13px]">Cómo llegar</Button>
            </div>
          )}
        </nav>
      </header>

      <main>
        {/* ------------------------------ HERO ----------------------------- */}
        <section className="nv-frame relative overflow-hidden">
          <Holly className="absolute -left-2 top-14 w-24 sm:top-16 sm:w-40" />
          <Holly className="absolute -right-2 top-14 w-24 -scale-x-100 sm:top-16 sm:w-40" />
          <Holly className="absolute -bottom-2 -left-2 w-24 -scale-y-100 sm:w-36" />
          <Holly className="absolute -bottom-2 -right-2 w-24 -scale-100 sm:w-36" />

          <div className="relative mx-auto flex max-w-[900px] flex-col items-center px-8 pb-24 pt-32 text-center sm:pb-28 sm:pt-44">
            {inviter && !gracias && (
              <p className="mb-6 inline-flex items-center gap-2 rounded-full border border-[var(--nv-red)]/30 bg-white/40 px-4 py-1.5 text-[14px]">
                <span className="grid size-5 place-items-center rounded-full bg-[var(--nv-red)] text-[11px] font-semibold text-[#FBF3DF]">{inviter[0]}</span>
                {inviter} te invita a sumarte
              </p>
            )}

            <h1>
              <span className="nv-display block text-[56px] font-semibold leading-[0.95] tracking-[-0.01em] text-[var(--nv-green)] sm:text-[100px]">
                {gracias ? 'Gracias,' : 'Recogida solidaria'}
              </span>
              <span className={`nv-display mt-3 block text-[38px] font-medium italic leading-[1.05] sm:mt-5 sm:text-[72px] ${RED}`}>
                {gracias ? 'Pamplona.' : <>Esta Navidad,<br />cada gesto cuenta</>}
              </span>
            </h1>
            <Rule className="mt-8 w-full" />

            {gracias ? (
              <Resultados r={resultados} />
            ) : (
              <>
                <p className="mt-8 max-w-xl text-[18px] leading-relaxed sm:text-[20px]">
                  Colabora con <em>La Gota de Leche Pamplona</em>, {navidadCampaign.partnerDescription}.
                </p>

                <div className="mt-10 flex flex-wrap items-center justify-center gap-4">
                  <Button href="#donar">¿Qué puedes donar?</Button>
                  <Button href={maps} external variant="line"><MapPin className="size-4" />Cómo llegar</Button>
                </div>

                <div role="timer" aria-label={`Quedan ${cd.d} días, ${cd.h} horas y ${cd.m} minutos para el cierre`} className="mt-14">
                  <p className={`nv-display text-[22px] italic ${RED}`}>{cd.done ? 'La recogida ha terminado' : 'Quedan'}</p>
                  <div className="mt-3 flex items-end justify-center gap-6 sm:gap-9" aria-hidden="true">
                    {[[cd.d, 'días'], [cd.h, 'horas'], [cd.m, 'min'], [cd.s, 'seg']].map(([v, l]) => (
                      <div key={l}>
                        <p className="nv-display text-[44px] font-semibold leading-none lining-nums tabular-nums text-[var(--nv-green)] sm:text-[60px]">{v}</p>
                        <p className="mt-2 text-[12px] uppercase tracking-[0.18em] text-[var(--nv-ink)]/60">{l}</p>
                      </div>
                    ))}
                  </div>
                  {!cd.done && <p className={`nv-display mt-4 text-[22px] italic ${RED}`}>para el {navidadDates.endLabel}</p>}
                </div>
              </>
            )}
          </div>
        </section>

        {!gracias && (
          <>
            {/* -------------------------- QUÉ PUEDES DONAR -------------------------- */}
            <section id="donar" className="scroll-mt-16 mx-auto max-w-[1100px] px-5 py-20 sm:px-8 sm:py-28">
              <div className="grid items-center gap-12 lg:grid-cols-2 lg:gap-16">
                <Reveal>
                  <div className="relative overflow-hidden rounded-[28px] shadow-[0_24px_60px_-28px_rgba(80,50,10,0.55)] ring-1 ring-[var(--nv-red)]/15">
                    <Image src="/navidad/cesta.jpg" alt="Cesta de mimbre con pañales, champú, un peine, un perfume, jabón y una toalla, rodeada de acebo." width={500} height={350} className="h-auto w-full" priority />
                  </div>
                </Reveal>
                <div>
                  <Reveal><Heading>¿Qué puedes donar?</Heading></Reveal>
                  <Reveal delay={0.05}>
                    <ul className="mt-8 space-y-3.5">
                      {CATEGORIAS.map((c) => (
                        <li key={c.id} className="flex items-baseline gap-3.5 text-[20px] sm:text-[22px]">
                          <span className="mt-2.5 size-2 shrink-0 rounded-full bg-[var(--nv-red)]" aria-hidden="true" />
                          <span>
                            {c.label}
                            {c.text && <span className="block text-[15px] text-[var(--nv-ink)]/65">({c.text})</span>}
                          </span>
                        </li>
                      ))}
                    </ul>
                    <p className="mt-5 text-[18px] italic text-[var(--nv-ink)]/80">Y cualquier otro producto de primera necesidad.</p>
                  </Reveal>
                  <Reveal delay={0.1}>
                    <p className="mt-8 border-l-2 border-[var(--nv-red)] pl-4 text-[16px] leading-relaxed text-[var(--nv-ink)]/80">
                      Valor máximo de los productos: <strong className={RED}>{navidadCampaign.maxValue}</strong>.
                    </p>
                  </Reveal>
                </div>
              </div>
            </section>

            {/* ------------------------ FECHA · VALOR · PUNTO ------------------------ */}
            <section id="punto" className="scroll-mt-16 border-y border-[var(--nv-red)]/20 bg-[var(--nv-paper-2)]/60 py-16 sm:py-20">
              <div className="mx-auto grid max-w-[1100px] gap-10 px-5 sm:px-8 md:grid-cols-[1fr_1fr_1.4fr] md:gap-0">
                <Reveal className="md:pr-8"><Fact icon={<CalendarDays className="size-8" strokeWidth={1.5} />} label="Fecha límite">
                  <span className="nv-display text-[30px] font-semibold text-[var(--nv-green)]">{navidadDates.endLabel}</span>
                </Fact></Reveal>
                <Reveal delay={0.05} className="md:border-l md:border-[var(--nv-red)]/30 md:px-8"><Fact icon={<Coins className="size-8" strokeWidth={1.5} />} label="Valor máximo de los productos">
                  <span className="nv-display text-[30px] font-semibold text-[var(--nv-green)]">{navidadCampaign.maxValue}</span>
                </Fact></Reveal>
                <Reveal delay={0.1} className="md:border-l md:border-[var(--nv-red)]/30 md:pl-8"><Fact icon={<MapPin className="size-8" strokeWidth={1.5} />} label="Punto de recogida">
                  <span className="block">{lugarRecogida.calle} · {lugarRecogida.cp}</span>
                  <span className="mt-3 flex flex-wrap gap-x-6 gap-y-2">
                    <TextLink href={maps} external>Cómo llegar</TextLink>
                    <TextLink href="/navidad/evento.ics">Añadir al calendario</TextLink>
                    <TextLink href={gcal} external>Google Calendar</TextLink>
                  </span>
                </Fact></Reveal>
              </div>
            </section>

            {/* ------------------------------ CÓMO DONAR ------------------------------ */}
            <section className="mx-auto max-w-[1100px] px-5 py-20 sm:px-8 sm:py-28">
              <Reveal><Heading className="text-center">Donar es muy fácil</Heading></Reveal>
              <ol className="mt-12 grid gap-10 sm:grid-cols-3">
                {[
                  ['Reúne tus productos', `Elige de la lista lo que puedas, hasta ${navidadCampaign.maxValue}.`],
                  ['Llévalos al punto', `${lugarRecogida.calle}, ${lugarRecogida.cp}.`],
                  ['Antes del 23 de diciembre', 'Es la fecha límite. Después, nosotros nos encargamos de que lleguen a las familias.'],
                ].map(([t, d], i) => (
                  <Reveal key={t} delay={i * 0.06}>
                    <li className="text-center">
                      <span className={`nv-display text-[64px] font-semibold italic leading-none ${RED}`}>{i + 1}</span>
                      <h3 className="nv-display mt-2 text-[26px] font-semibold leading-tight text-[var(--nv-green)]">{t}</h3>
                      <p className="mx-auto mt-2 max-w-[28ch] text-[16px] leading-relaxed text-[var(--nv-ink)]/75">{d}</p>
                    </li>
                  </Reveal>
                ))}
              </ol>
            </section>

            {/* ------------------------------- ALMACÉN ------------------------------- */}
            <section id="almacen" className="scroll-mt-16 border-t border-[var(--nv-red)]/20 py-20 sm:py-28">
              <div className="mx-auto max-w-[1100px] px-5 sm:px-8">
                <Reveal><Heading className="text-center">Aquí llega lo que traes</Heading></Reveal>
                <Reveal delay={0.05}>
                  <p className="mx-auto mt-5 max-w-xl text-center text-[17px] leading-relaxed text-[var(--nv-ink)]/80">
                    Es el almacén de {navidadCampaign.partner}: aquí se recibe, se ordena y se reparte todo lo que se dona.
                  </p>
                </Reveal>
                <div className="mt-12 grid grid-cols-2 gap-3 sm:gap-5 lg:grid-cols-3">
                  {ALMACEN.map((f, i) => (
                    <Reveal key={f.src} delay={i * 0.06} className={i === 0 ? 'col-span-2 lg:col-span-1' : ''}>
                      <figure>
                        <div className={`relative overflow-hidden rounded-2xl bg-[var(--nv-paper-2)] ring-1 ring-[var(--nv-red)]/15 ${i === 0 ? 'aspect-[4/5] lg:aspect-[3/4]' : 'aspect-[3/4]'}`}>
                          <Image src={f.src} alt={f.alt} fill sizes="(min-width: 1024px) 33vw, (min-width: 640px) 50vw, 100vw" className="object-cover" />
                        </div>
                        <figcaption className="mt-3 text-[14px] italic leading-snug text-[var(--nv-ink)]/65">{f.caption}</figcaption>
                      </figure>
                    </Reveal>
                  ))}
                </div>
              </div>
            </section>

            {/* --------------------------- DIFUNDE Y ESCRIBE --------------------------- */}
            <section id="ayuda" className="scroll-mt-16 border-t border-[var(--nv-red)]/20 bg-[var(--nv-paper-2)]/60 py-20 sm:py-24">
              <div className="mx-auto max-w-[1100px] px-5 sm:px-8">
                <Reveal><Heading className="text-center">Cada gesto cuenta</Heading></Reveal>
                <div className={`mt-12 grid gap-5 ${navidadCampaign.whatsapp ? 'md:grid-cols-2' : 'mx-auto max-w-xl'}`}>
                  <Reveal className="flex flex-col rounded-3xl border border-[var(--nv-red)]/25 bg-[var(--nv-paper)]/70 p-7 sm:p-9">
                    <h3 className="nv-display text-[28px] font-semibold leading-tight text-[var(--nv-green)]">Difunde la campaña</h3>
                    <p className="mt-3 flex-1 text-[16px] leading-relaxed text-[var(--nv-ink)]/75">Reenvía esta página a tus grupos y a tus vecinos: cada mensaje suma productos.</p>
                    <Button href="https://wa.me/" external variant="line" className="mt-7" onClick={(e) => { e.currentTarget.href = waLink(shareUrl()); }}>
                      <MessageCircle className="size-4" />Compartir por WhatsApp
                    </Button>
                  </Reveal>
                  {navidadCampaign.whatsapp && (
                    <Reveal delay={0.06} className="flex flex-col rounded-3xl border border-[var(--nv-red)]/25 bg-[var(--nv-paper)]/70 p-7 sm:p-9">
                      <h3 className="nv-display text-[28px] font-semibold leading-tight text-[var(--nv-green)]">¿Dudas? Escríbenos</h3>
                      <p className="mt-3 flex-1 text-[16px] leading-relaxed text-[var(--nv-ink)]/75">Qué traer, cómo llegar o si no puedes acercarte: te contestamos nosotros.</p>
                      <Button href={contactLink(navidadCampaign.whatsappMessage)} external className="mt-7">
                        <MessageCircle className="size-4" />Escribir por WhatsApp
                      </Button>
                    </Reveal>
                  )}
                </div>
              </div>
            </section>
          </>
        )}

        {/* ---------------------------- CON QUIÉN --------------------------- */}
        <section aria-labelledby="con-quien" className="border-t border-[var(--nv-red)]/20 py-20">
          <div className="mx-auto flex max-w-[800px] flex-col items-center gap-7 px-5 text-center sm:px-8">
            <Reveal><p id="con-quien" className={`nv-display text-[22px] italic ${RED}`}>Con quién lo hacemos</p></Reveal>
            <Reveal delay={0.05}><Logos size="lg" /></Reveal>
            <Reveal delay={0.1}>
              <p className="text-[17px] leading-relaxed text-[var(--nv-ink)]/80">
                <em>La Gota de Leche Pamplona</em> es una asociación benéfica sin ánimo de lucro que arropa a las familias de la comarca de Pamplona
                en situación de vulnerabilidad alimentaria, para que niños y niñas crezcan con bienestar.
                Rotaract es un club de jóvenes voluntarios, impulsado por Rotary, que une servicio a la comunidad, liderazgo y amistad.
              </p>
            </Reveal>
            <Reveal delay={0.15}>
              <figure className="max-w-xl border-t border-[var(--nv-red)]/25 pt-6">
                <blockquote className="nv-display text-[24px] italic leading-snug text-[var(--nv-green)] sm:text-[28px]">
                  «Todos los niños y niñas tienen derecho a crecer en un ambiente de felicidad, amor y comprensión.»
                </blockquote>
                <figcaption className={`mt-3 text-[14px] ${RED}`}>Convención de los Derechos del Niño · ONU, 1989</figcaption>
              </figure>
            </Reveal>
          </div>
        </section>

        {/* ------------------------------- FAQ ------------------------------ */}
        {!gracias && (
          <section id="preguntas" className="scroll-mt-16 border-t border-[var(--nv-red)]/20 py-20">
            <div className="mx-auto max-w-[800px] px-5 sm:px-8">
              <Reveal><Heading className="text-center">Preguntas frecuentes</Heading></Reveal>
              <div className="mt-10">
                {FAQ.map(([q, a]) => (
                  <details key={q} className="group border-b border-[var(--nv-red)]/20 first:border-t">
                    <summary className="flex min-h-14 cursor-pointer list-none items-center justify-between gap-6 py-5 text-[18px] font-medium transition hover:text-[var(--nv-red)] [&::-webkit-details-marker]:hidden">
                      {q}
                      <Plus className="size-4 shrink-0 text-[var(--nv-red)] transition duration-300 group-open:rotate-45" />
                    </summary>
                    <p className="-mt-2 pb-6 pr-10 text-[16px] leading-relaxed text-[var(--nv-ink)]/75">{a}</p>
                  </details>
                ))}
              </div>
            </div>
          </section>
        )}
      </main>

      {/* ------------------------------ FOOTER ----------------------------- */}
      <footer className="relative overflow-hidden border-t border-[var(--nv-red)]/20 pb-28 lg:pb-12">
        <div className="mx-auto max-w-[1000px] px-5 pt-16 text-center sm:px-8">
          <div className="nv-ribbon mx-auto max-w-[640px] px-10 py-8 shadow-[0_10px_30px_-18px_rgba(80,50,10,0.6)] sm:py-10">
            <p className={`nv-display text-[34px] font-semibold italic leading-none sm:text-[48px] ${RED}`}>¡Gracias por tu solidaridad!</p>
          </div>
          <p className="mt-10 text-[15px] text-[var(--nv-ink)]/75">
            Más información en: <span className={`font-semibold ${RED}`}>{navidadCampaign.siteLabel}</span>
          </p>
          <div className="mt-10 flex flex-col items-center gap-3 border-t border-[var(--nv-red)]/20 pt-6 text-[13px] text-[var(--nv-ink)]/60 sm:flex-row sm:justify-between">
            <div className="flex items-center gap-4">
              <span className="rounded border border-[var(--nv-red)]/30 px-1.5 py-0.5 font-mono text-[11px]">{navidadCampaign.hashtag}</span>
              <Link href="/navidad/privacidad" className="hover:text-[var(--nv-red)]">Privacidad y aviso legal</Link>
              <Link href="/" className="hover:text-[var(--nv-red)]">Rotaract Pamplona</Link>
            </div>
            <p>© {navidadCampaign.year} {navidadCampaign.organizer} · con {navidadCampaign.partner}</p>
          </div>
        </div>
      </footer>

      {/* Botón fijo inferior en móvil */}
      {!gracias && (
        <div className={`fixed inset-x-0 bottom-0 z-40 border-t border-[var(--nv-red)]/20 bg-[var(--nv-paper)]/92 px-5 pb-[max(12px,env(safe-area-inset-bottom))] pt-3 backdrop-blur-md transition-transform duration-300 md:hidden ${dockHidden ? 'translate-y-full' : ''}`}>
          <a href={maps} target="_blank" rel="noopener noreferrer" className="flex min-h-12 w-full items-center justify-center gap-2 rounded-full bg-[var(--nv-red)] text-[15px] font-semibold text-[#FBF3DF]">
            <MapPin className="size-4" />Cómo llegar · hasta el 23 dic
          </a>
        </div>
      )}
    </div>
  );
}

/* ------------------------------- secciones -------------------------------- */

function Resultados({ r }: { r: Resultados }) {
  const items = ([['cajas', 'cajas entregadas'], ['kilos', 'kilos de productos'], ['familias', 'familias a las que llega'], ['voluntarios', 'voluntarios']] as const)
    .filter(([k]) => r[k]);
  return (
    <div className="mt-8 w-full">
      <p className="mx-auto max-w-xl text-[18px] leading-relaxed">
        {r.texto ?? 'La recogida ha terminado. Estamos contando todo lo recogido: muy pronto, los resultados aquí.'}
      </p>
      {items.length > 0 && (
        <dl className="mt-10 grid grid-cols-2 gap-y-8 lg:grid-cols-4">
          {items.map(([k, l]) => (
            <div key={k}>
              <dt className="nv-display text-[48px] font-semibold leading-none tabular-nums text-[var(--nv-green)] sm:text-[64px]"><CountUp to={r[k]!} /></dt>
              <dd className="mt-3 text-[14px] text-[var(--nv-ink)]/70">{l}</dd>
            </div>
          ))}
        </dl>
      )}
    </div>
  );
}
