'use client';

import { useEffect, useRef, useState } from 'react';
import Image from 'next/image';
import Link from 'next/link';
import { motion, useReducedMotion, useScroll, useTransform } from 'motion/react';
import { ArrowUpRight, Check, MapPin, MessageCircle, Plus, X } from 'lucide-react';
import { CountUp, EASE, Reveal } from '@/components/polio/shared';
import { polioLogos } from '@/lib/polio/config';
import {
  ACEPTAMOS, CATEGORIAS, NO_ACEPTAMOS, PUNTOS, URGENTE, contactLink, mapsUrl, navidadCampaign, navidadDates, visita,
  type CampaignMode, type Resultados,
} from '@/lib/navidad/config';
import { LightsCanvas } from './LightsCanvas';
import { shareUrl, waLink } from './shared';

const GOLD = '#E9B44C';

const CHAPTERS = [
  { id: 'recogemos', n: '01', label: 'Qué traer' },
  { id: 'puntos', n: '02', label: 'Puntos' },
  { id: 'ayuda', n: '03', label: 'Cómo ayudar' },
  { id: 'almacen', n: '04', label: 'El almacén' },
  { id: 'apuntate', n: '05', label: 'Únete' },
] as const;

const ALMACEN = [
  {
    src: '/navidad/almacen-equipo.jpg',
    alt: 'Voluntarios de Rotaract y de la Fundación Gota de Leche sonriendo delante de estanterías llenas de pañales y botes de leche infantil.',
    caption: 'Rotaract y el equipo de la Fundación, en el almacén.',
  },
  {
    src: '/navidad/almacen-nave.jpg',
    alt: 'Interior del almacén: cajas de leche apiladas, carros de compra y palés listos para repartir.',
    caption: 'Leche, conservas y carros: así se prepara cada reparto.',
  },
  {
    src: '/navidad/almacen-estanteria.jpg',
    alt: 'Rincón del almacén con cajas de pañales, cajas de fruta y carritos de bebé plegados.',
    caption: 'Cajas de pañales y carritos de bebé esperando a una familia.',
  },
];

const FAQ = [
  ['¿Puedo llevar ropa o juguetes usados?', 'No. Para esta recogida la Fundación solo puede aceptar productos nuevos o sin abrir.'],
  ['¿Tengo que avisar antes de donar?', 'No. Lleva tu bolsa a cualquier punto en su horario. Si tienes dudas, escríbenos por WhatsApp.'],
  ['¿Y si no puedo ir a ningún punto?', 'Escríbenos por WhatsApp. Intentaremos que un voluntario lo recoja o te propondremos otra opción.'],
  ['¿Qué pasa con lo que no sirva?', 'Lo que la Fundación no pueda usar se dona a otras entidades sociales de Pamplona.'],
  ['¿Hace falta ser de Rotaract?', 'No. La campaña está abierta a todo el mundo, y el voluntariado también.'],
  ['¿Qué haréis con mis datos?', 'Solo los usamos para organizar esta recogida. No los cedemos ni los vendemos. Cada mensaje incluye cómo darte de baja.'],
] as const;

/* --------------------------------- hooks ---------------------------------- */

/** Cuenta atrás hasta la apertura y, una vez abierta, hasta el cierre. */
function useCountdown() {
  const start = Date.parse(navidadDates.start), end = Date.parse(navidadDates.end);
  const [now, setNow] = useState<number | null>(null);
  useEffect(() => {
    let id: ReturnType<typeof setTimeout>;
    const tick = () => { setNow(Date.now()); id = setTimeout(tick, 1000 - (Date.now() % 1000)); };
    tick();
    return () => clearTimeout(id);
  }, []);
  if (now === null) return { label: 'Empieza la recogida en', done: false, d: '--', h: '--', m: '--', s: '--' };
  const opening = now < start;
  const ms = Math.max(0, (opening ? start : end) - now);
  const s = Math.floor(ms / 1000);
  const p = (n: number) => String(n).padStart(2, '0');
  return {
    label: opening ? 'Empieza la recogida en' : 'Quedan para el cierre',
    done: !opening && ms === 0,
    d: p(Math.floor(s / 86400)), h: p(Math.floor(s / 3600) % 24), m: p(Math.floor(s / 60) % 60), s: p(s % 60),
  };
}

function useActiveChapter() {
  const [active, setActive] = useState<string | null>(null);
  useEffect(() => {
    const els = CHAPTERS.map((c) => document.getElementById(c.id)).filter(Boolean) as HTMLElement[];
    const io = new IntersectionObserver(
      (entries) => entries.forEach((e) => e.isIntersecting && setActive(e.target.id)),
      { rootMargin: '-45% 0px -50% 0px' },
    );
    els.forEach((el) => io.observe(el));
    return () => io.disconnect();
  }, []);
  return active;
}

/* ------------------------------- primitivas ------------------------------- */

function Kicker({ n, children, className = '' }: { n?: string; children: React.ReactNode; className?: string }) {
  return (
    <p className={`flex items-center gap-3 text-[11px] font-medium uppercase tracking-[0.22em] text-white/45 ${className}`}>
      {n && <span className="font-mono text-white/70">{n}</span>}
      {n && <span className="h-px w-6 bg-white/25" aria-hidden="true" />}
      {children}
    </p>
  );
}

function Title({ children, className = '' }: { children: React.ReactNode; className?: string }) {
  return <h2 className={`pe-sans text-[34px] leading-[1.05] sm:text-[48px] lg:text-[56px] ${className}`}>{children}</h2>;
}

function SubtleLink({ href, children, external = false, onClick }: { href: string; children: React.ReactNode; external?: boolean; onClick?: () => void }) {
  return (
    <a href={href} onClick={onClick} {...(external ? { target: '_blank', rel: 'noopener noreferrer' } : {})}
      className="group inline-flex items-center gap-1.5 border-b border-white/25 pb-0.5 text-[14px] text-white/75 transition hover:border-white hover:text-white">
      {children}
      <ArrowUpRight className="size-3.5 transition group-hover:-translate-y-0.5 group-hover:translate-x-0.5" />
    </a>
  );
}

function GoldButton({ href, children, className = '' }: { href: string; children: React.ReactNode; className?: string }) {
  return (
    <a href={href} className={`inline-flex min-h-12 items-center justify-center rounded-full bg-[#E9B44C] px-7 text-[15px] font-semibold text-black transition hover:bg-[#F2C468] ${className}`}>
      {children}
    </a>
  );
}

/** Logos: Rotaract en su color original sobre blanco y la Fundación en texto hasta tener su logo. */
function Logos({ size = 'sm' }: { size?: 'sm' | 'lg' }) {
  const lg = size === 'lg';
  return (
    <span className={`inline-flex items-center rounded-full bg-white text-black ${lg ? 'max-w-full gap-4 px-6 py-4 sm:gap-8 sm:px-10 sm:py-5' : 'gap-3 px-3.5 py-1.5'}`}>
      <Image src={polioLogos.rotaract} alt="Rotaract Horizon Pamplona" width={994} height={312} className={`${lg ? 'h-9 sm:h-14' : 'h-6 sm:h-7'} w-auto`} />
      <span className={`w-px bg-black/15 ${lg ? 'h-8 sm:h-10' : 'h-5'}`} aria-hidden="true" />
      <span className={`whitespace-nowrap font-medium tracking-tight ${lg ? 'text-[15px] sm:text-[22px]' : 'text-[12px] sm:text-[13px]'}`}>Gota de Leche</span>
    </span>
  );
}

/** Pendiente de confirmar con la Fundación: visible a propósito hasta que se sustituya. */
function Tbd({ children }: { children: React.ReactNode }) {
  return <span className="rounded border border-dashed border-[#E9B44C]/60 bg-[#E9B44C]/10 px-1.5 text-[#F2C468]">{children}</span>;
}

/* --------------------------------- página --------------------------------- */

interface Props { mode: CampaignMode; inviter: string | null; resultados: Resultados; siteUrl: string }

export function NavidadLanding({ mode, inviter, resultados, siteUrl }: Props) {
  const [scrolled, setScrolled] = useState(false);
  const [dockHidden, setDockHidden] = useState(false);
  const reduce = useReducedMotion();
  const active = useActiveChapter();
  const cd = useCountdown();
  const heroRef = useRef<HTMLElement>(null);
  const { scrollYProgress: heroP } = useScroll({ target: heroRef, offset: ['start start', 'end start'] });
  const copyY = useTransform(heroP, [0, 1], [0, -60]);
  const gracias = mode === 'gracias';
  const abiertos = PUNTOS.filter((p) => p.estado === 'abierto').length || PUNTOS.length;
  const gcal = `https://calendar.google.com/calendar/render?action=TEMPLATE&text=${encodeURIComponent(`Recogida solidaria de Navidad · ${navidadCampaign.partner}`)}&dates=20261210/20261221&details=${encodeURIComponent(`Puntos y horarios: ${siteUrl}/navidad#puntos`)}`;

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 24);
    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  // Botón fijo inferior en móvil: se oculta con la sección «Únete» a la vista.
  useEffect(() => {
    const el = document.getElementById('apuntate');
    if (!el) return;
    const io = new IntersectionObserver(([e]) => setDockHidden(e.isIntersecting), { threshold: 0.05 });
    io.observe(el);
    return () => io.disconnect();
  }, []);


  return (
    <div className="pe min-h-screen bg-[#050B08] text-white selection:bg-[#E9B44C]/50">
      {/* ------------------------------ NAV ------------------------------ */}
      <header className={`fixed inset-x-0 top-0 z-50 transition-colors duration-500 ${scrolled ? 'border-b border-white/10 bg-[#050B08]/80 backdrop-blur-xl' : 'border-b border-transparent'}`}>
        <nav aria-label="Campaña" className="mx-auto flex h-16 max-w-[1400px] items-center justify-between gap-6 px-5 sm:px-8 lg:px-10">
          <Link href="/navidad" aria-label="Navidad Solidaria, inicio"><Logos /></Link>
          {!gracias && (
            <ol className="hidden items-center gap-7 lg:flex">
              {CHAPTERS.map((c) => (
                <li key={c.id}>
                  <a href={`#${c.id}`} aria-current={active === c.id ? 'location' : undefined}
                    className={`relative text-[13px] transition-colors ${active === c.id ? 'text-white' : 'text-white/50 hover:text-white'}`}>
                    {c.label}
                    <span className={`absolute -bottom-[21px] left-0 h-px bg-white transition-all duration-500 ${active === c.id ? 'w-full' : 'w-0'}`} />
                  </a>
                </li>
              ))}
            </ol>
          )}
          {!gracias && (
            <a href="#apuntate" className="hidden min-h-10 items-center rounded-full bg-[#E9B44C] px-5 text-[13px] font-semibold text-black transition hover:bg-[#F2C468] sm:inline-flex">
              Quiero ayudar
            </a>
          )}
        </nav>
      </header>

      <main>
        {/* ------------------------------ HERO ----------------------------- */}
        <section ref={heroRef} className="relative isolate flex min-h-[100svh] flex-col justify-end overflow-hidden">
          <div className="absolute inset-0 -z-20 bg-[radial-gradient(120%_80%_at_75%_20%,#14402C_0%,#0A2017_38%,#050B08_75%)]" aria-hidden="true" />
          <LightsCanvas className="absolute inset-0 -z-10 h-full w-full" />
          <div className="absolute inset-0 -z-10 bg-gradient-to-t from-[#050B08] via-[#050B08]/30 to-transparent" aria-hidden="true" />

          <motion.div style={{ y: reduce ? 0 : copyY }} className="mx-auto w-full max-w-[1400px] px-5 pb-28 pt-32 sm:px-8 lg:px-10 lg:pb-14">
            <motion.ul initial={reduce ? false : { opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.8, ease: EASE }}
              className="flex flex-wrap items-center gap-x-5 gap-y-2 text-[12px] text-white/75">
              <li className="flex items-center gap-1.5"><span className="size-1.5 rounded-full bg-[#E9B44C]" />Navidad Solidaria · {navidadCampaign.partner}</li>
              <li>{navidadDates.longLabel}</li>
              <li className="flex items-center gap-1.5"><MapPin className="size-3.5 text-white/50" />{abiertos} puntos en Pamplona</li>
            </motion.ul>

            {inviter && !gracias && (
              <motion.p initial={reduce ? false : { opacity: 0 }} animate={{ opacity: 1 }} transition={{ delay: 0.3 }}
                className="mt-6 inline-flex items-center gap-2 rounded-full bg-white/10 px-3.5 py-1.5 text-[13px] text-white backdrop-blur-md">
                <span className="grid size-5 place-items-center rounded-full bg-[#E9B44C] text-[11px] font-semibold text-black">{inviter[0]}</span>
                {inviter} te invita a ayudar esta Navidad
              </motion.p>
            )}

            <h1 className="mt-6 max-w-5xl font-display text-[54px] leading-[0.94] tracking-[-0.025em] sm:text-[96px] lg:text-[124px]">
              {(gracias
                ? [<>Gracias,</>, <em key="g" style={{ color: GOLD }}>Pamplona.</em>]
                : [<>Esta Navidad,</>, <>con una <em style={{ color: GOLD }}>gota de leche.</em></>]
              ).map((line, i) => (
                <span key={i} className="block overflow-hidden pb-[0.05em]">
                  <motion.span className="block" initial={reduce ? false : { y: '105%' }} animate={{ y: '0%' }} transition={{ duration: 1.1, delay: 0.1 + i * 0.1, ease: EASE }}>
                    {line}
                  </motion.span>
                </span>
              ))}
            </h1>

            {gracias ? (
              <Resultados r={resultados} />
            ) : (
              <div className="mt-10 grid gap-10 border-t border-white/15 pt-8 lg:grid-cols-[1fr_auto] lg:items-end">
                <Reveal delay={0.4} y={12}>
                  <p className="max-w-md text-[16px] leading-relaxed text-white/65">
                    Recogemos alimentación infantil, higiene del bebé, juguetes y ropa de abrigo <strong className="font-medium text-white">nuevos</strong> para
                    las familias que acompaña la Fundación Gota de Leche. Elige tu punto y tráelo.
                  </p>
                  {mode === 'convocatoria' && (
                    <p className="mt-4 max-w-md border-l-2 border-[#E9B44C] pl-3 text-[14px] text-white/70">
                      Aún no hemos abierto: <span className="text-white">ahora buscamos voluntarios y comercios</span> que quieran ser punto de recogida.
                    </p>
                  )}
                  <div className="mt-7 flex flex-wrap items-center gap-x-7 gap-y-4">
                    <GoldButton href="#apuntate">Quiero ayudar</GoldButton>
                    <SubtleLink href="#puntos">Ver puntos de recogida</SubtleLink>
                  </div>
                </Reveal>

                <Reveal delay={0.55} y={12} className="lg:min-w-[380px]">
                  <div role="timer" aria-label={`${cd.label} ${cd.d} días, ${cd.h} horas y ${cd.m} minutos`}>
                    <p className="text-[11px] uppercase tracking-[0.22em] text-white/45">{cd.label}</p>
                    <div className="mt-2 flex items-end gap-5 sm:gap-7" aria-hidden="true">
                      {[[cd.d, 'días'], [cd.h, 'horas'], [cd.m, 'min'], [cd.s, 'seg']].map(([v, l]) => (
                        <div key={l}>
                          <p className="pe-sans text-[40px] font-light leading-none tabular-nums sm:text-[52px]">{v}</p>
                          <p className="mt-2 text-[11px] text-white/45">{l}</p>
                        </div>
                      ))}
                    </div>
                  </div>
                </Reveal>
              </div>
            )}
          </motion.div>
        </section>

        {!gracias && (
          <>
            {/* -------------------------- 01 QUÉ TRAER -------------------------- */}
            <section id="recogemos" className="mx-auto max-w-[1400px] scroll-mt-16 px-5 py-24 sm:px-8 sm:py-36 lg:px-10">
              <div className="grid gap-10 lg:grid-cols-12">
                <div className="lg:col-span-3"><Reveal><Kicker n="01">Qué traer</Kicker></Reveal></div>
                <div className="lg:col-span-9">
                  <Reveal><Title className="max-w-3xl">Lo básico, nuevo y sin abrir. <span className="text-white/40">Eso es lo que más necesitan.</span></Title></Reveal>
                </div>
              </div>
              <dl className="mt-16 grid border-t border-white/10 sm:grid-cols-2 lg:grid-cols-4">
                {CATEGORIAS.map((c, i) => (
                  <Reveal key={c.id} delay={i * 0.06} className={`border-b border-white/10 py-8 sm:pr-8 lg:border-b-0 ${i % 2 ? 'sm:border-l sm:pl-8' : ''} ${i > 0 ? 'lg:border-l lg:pl-8' : ''}`}>
                    <p className="font-mono text-[12px] text-white/40">0{i + 1}</p>
                    <dt className="pe-sans mt-4 text-[24px] leading-tight">{c.label}</dt>
                    <dd className="mt-3 text-[14px] leading-relaxed text-white/55">{c.text}</dd>
                  </Reveal>
                ))}
              </dl>
              <p className="mt-8 text-[15px] text-white/70"><span className="text-[11px] uppercase tracking-[0.18em] text-[#E9B44C]">Lo más urgente</span>&nbsp;&nbsp;<Tbd>{URGENTE}</Tbd></p>

              {/* Lineamientos */}
              <div className="mt-24 grid gap-10 lg:grid-cols-12">
                <div className="lg:col-span-3"><Reveal><Kicker>Antes de llevarlo</Kicker></Reveal></div>
                <div className="grid gap-10 sm:grid-cols-2 lg:col-span-9">
                  {[
                    { title: 'Sí aceptamos', items: ACEPTAMOS, icon: <Check className="size-3.5" strokeWidth={3} />, cls: 'bg-[#E9B44C] text-black' },
                    { title: 'No podemos aceptar', items: NO_ACEPTAMOS, icon: <X className="size-3.5" strokeWidth={3} />, cls: 'bg-white/15 text-white' },
                  ].map((col, i) => (
                    <Reveal key={col.title} delay={i * 0.08}>
                      <h3 className="pe-sans flex items-center gap-3 text-[22px]"><span className={`grid size-6 place-items-center rounded-full ${col.cls}`}>{col.icon}</span>{col.title}</h3>
                      <ul className="mt-5 divide-y divide-white/10 border-y border-white/10">
                        {col.items.map((t) => <li key={t} className="py-3.5 text-[15px] text-white/75">{t}</li>)}
                      </ul>
                    </Reveal>
                  ))}
                  <Reveal className="sm:col-span-2">
                    <ol className="grid gap-6 sm:grid-cols-3">
                      {['Júntalo en una bolsa cerrada.', 'Pega una nota con la edad o talla si es ropa o juguete.', `Llévalo a tu punto, en su horario, antes del ${navidadDates.rangeLabel.split('–')[1]}.`].map((t, i) => (
                        <li key={t} className="flex gap-4">
                          <span className="font-display text-[40px] leading-none text-[#E9B44C]">{i + 1}</span>
                          <span className="pt-1 text-[15px] leading-relaxed text-white/70">{t}</span>
                        </li>
                      ))}
                    </ol>
                    <p className="mt-6 text-[13px] text-white/40">Lo que la Fundación no pueda usar se donará a otras entidades sociales de Pamplona.</p>
                  </Reveal>
                </div>
              </div>
            </section>

            {/* --------------------------- 02 PUNTOS ---------------------------- */}
            <section id="puntos" className="scroll-mt-16 border-t border-white/10 py-24 sm:py-36">
              <div className="mx-auto max-w-[1400px] px-5 sm:px-8 lg:px-10">
                <div className="grid gap-8 lg:grid-cols-12 lg:items-end">
                  <div className="lg:col-span-7">
                    <Reveal><Kicker n="02">Puntos de recogida</Kicker></Reveal>
                    <Reveal delay={0.05}><Title className="mt-6">Elige el que te pille más cerca.</Title></Reveal>
                  </div>
                  <Reveal delay={0.1} className="lg:col-span-5">
                    <p className="text-[16px] leading-relaxed text-white/60">{navidadDates.longLabel}, en horario de cada punto. Si un punto se llena, lo marcamos aquí y te proponemos otro.</p>
                  </Reveal>
                </div>

                <ol className="mt-14 divide-y divide-white/10 border-y border-white/10">
                  {PUNTOS.map((p, i) => (
                    <Reveal key={p.id} delay={i * 0.06}>
                      <li className={`grid gap-3 py-7 sm:grid-cols-[1fr_1fr_auto] sm:items-center sm:gap-8 ${p.estado !== 'abierto' ? 'opacity-50' : ''}`}>
                        <div>
                          <p className="flex items-center gap-3 text-[20px] text-white">
                            {p.nombre}
                            {p.estado !== 'abierto' && <span className="rounded-full border border-white/25 px-2 py-0.5 text-[11px] uppercase tracking-wider text-white/70">{p.estado}</span>}
                          </p>
                          <p className="mt-1 text-[14px] text-white/50">{p.direccion}</p>
                        </div>
                        <p className="text-[15px] text-white/70">{p.horario}</p>
                        <SubtleLink href={mapsUrl(p.direccion)} external>Cómo llegar</SubtleLink>
                      </li>
                    </Reveal>
                  ))}
                </ol>

                <div className="mt-20 grid gap-10 lg:grid-cols-12">
                  <div className="lg:col-span-3"><Reveal><Kicker>Fechas clave</Kicker></Reveal></div>
                  <div className="lg:col-span-9">
                    <ol className="divide-y divide-white/10 border-y border-white/10">
                      {navidadDates.milestones.map((m, i) => (
                        <Reveal key={m.date} delay={i * 0.05}>
                          <li className="grid grid-cols-[112px_1fr] items-center gap-6 py-5 sm:grid-cols-[180px_1fr_auto]">
                            <span className={`font-display text-[26px] leading-none sm:text-[36px] ${i === 1 ? 'text-[#E9B44C]' : ''}`}>{m.date}</span>
                            <span className="text-[15px] text-white/80 sm:text-[17px]">{m.text}</span>
                            <span className="hidden font-mono text-[12px] text-white/35 sm:block">0{i + 1}</span>
                          </li>
                        </Reveal>
                      ))}
                    </ol>
                    <div className="mt-7 flex flex-wrap gap-x-7 gap-y-3">
                      <SubtleLink href="/navidad/evento.ics">Añadir al calendario</SubtleLink>
                      <SubtleLink href={gcal} external>Google Calendar</SubtleLink>
                    </div>
                  </div>
                </div>
              </div>
            </section>

            {/* ------------------------- 03 CÓMO AYUDAR ------------------------- */}
            <section id="ayuda" className="scroll-mt-16 border-t border-white/10 py-24 sm:py-36">
              <div className="mx-auto max-w-[1400px] px-5 sm:px-8 lg:px-10">
                <Reveal><Kicker n="03">Cómo ayudar</Kicker></Reveal>
                <Reveal delay={0.05}><Title className="mt-6 max-w-xl">No todo es traer una bolsa.</Title></Reveal>
                <div className="mt-14 grid border-t border-white/10 sm:grid-cols-2 lg:grid-cols-4">
                  {([
                    { title: 'Dona', text: 'Llena una bolsa con productos nuevos y llévala a tu punto.', link: ['Ver los puntos', '#puntos'] },
                    { title: 'Ven el 15 de diciembre', text: 'Vamos a la Fundación a clasificar lo recogido y preparar los lotes. Cuantas más manos, mejor.', link: ['Quiero ir', '#apuntate'] },
                    { title: 'Sé punto de recogida', text: 'Si tienes un comercio o una entidad en Pamplona, pon una caja y aparece en esta página.', link: ['Escríbenos', '#apuntate'] },
                    { title: 'Difunde', text: 'Reenvía esta página a tus grupos. Cada mensaje suma bolsas.', link: 'share' },
                  ] as const).map((w, i) => (
                    <Reveal key={w.title} delay={i * 0.06}
                      className={`border-b border-white/10 py-8 sm:pr-8 lg:border-b-0 ${i % 2 ? 'sm:border-l sm:pl-8' : ''} ${i > 0 ? 'lg:border-l lg:pl-8' : ''}`}>
                      <p className="font-mono text-[12px] text-white/40">0{i + 1}</p>
                      <h3 className="pe-sans mt-4 text-[24px] leading-tight">{w.title}</h3>
                      <p className="mt-3 text-[14px] leading-relaxed text-white/55">{w.text}</p>
                      <div className="mt-5">
                        {w.link === 'share' ? (
                          <a href="https://wa.me/" onClick={(e) => { e.currentTarget.href = waLink(shareUrl()); }} target="_blank" rel="noopener noreferrer"
                            className="inline-flex items-center gap-1.5 border-b border-white/25 pb-0.5 text-[14px] text-white/75 transition hover:border-white hover:text-white">
                            Compartir por WhatsApp <ArrowUpRight className="size-3.5" />
                          </a>
                        ) : (
                          <SubtleLink href={w.link[1]}>{w.link[0]}</SubtleLink>
                        )}
                      </div>
                    </Reveal>
                  ))}
                </div>
                <p className="mt-6 text-[13px] text-white/45">
                  ¿Prefieres donar dinero? Hazlo directamente a la Fundación:{' '}
                  {navidadCampaign.donationUrl
                    ? <a href={navidadCampaign.donationUrl} target="_blank" rel="noopener noreferrer" className="underline underline-offset-2 hover:text-white">donar a la Fundación Gota de Leche</a>
                    : <Tbd>Bizum o cuenta de la Fundación por confirmar</Tbd>}
                </p>
              </div>
            </section>

            {/* ---------------------------- 04 EL ALMACÉN --------------------------- */}
            <section id="almacen" className="scroll-mt-16 border-t border-white/10 py-24 sm:py-36">
              <div className="mx-auto max-w-[1400px] px-5 sm:px-8 lg:px-10">
                <div className="grid gap-8 lg:grid-cols-12 lg:items-end">
                  <div className="lg:col-span-7">
                    <Reveal><Kicker n="04">El almacén</Kicker></Reveal>
                    <Reveal delay={0.05}><Title className="mt-6">Aquí llega lo que traes.</Title></Reveal>
                  </div>
                  <Reveal delay={0.1} className="lg:col-span-5">
                    <p className="text-[16px] leading-relaxed text-white/60">
                      Es el almacén de la {navidadCampaign.partner} en Pamplona. Aquí se recibe, se ordena y se reparte todo lo que se dona:
                      pañales, leche infantil, carritos y lo que las familias necesitan cada semana. El {visita.shortLabel} venimos a echar una mano.
                    </p>
                  </Reveal>
                </div>
                <div className="mt-14 grid grid-cols-2 gap-3 sm:gap-4 lg:grid-cols-3">
                  {ALMACEN.map((f, i) => (
                    <Reveal key={f.src} delay={i * 0.06} className={i === 0 ? 'col-span-2 lg:col-span-1' : ''}>
                      <figure>
                        <div className={`relative overflow-hidden rounded-2xl bg-white/5 ${i === 0 ? 'aspect-[4/5] lg:aspect-[3/4]' : 'aspect-[3/4]'}`}>
                          <Image src={f.src} alt={f.alt} fill sizes="(min-width: 1024px) 33vw, (min-width: 640px) 50vw, 100vw" className="object-cover" />
                        </div>
                        <figcaption className="mt-3 text-[13px] leading-snug text-white/50">{f.caption}</figcaption>
                      </figure>
                    </Reveal>
                  ))}
                </div>
              </div>
            </section>

            {/* ----------------------------- 05 ÚNETE ---------------------------- */}
            <section id="apuntate" className="scroll-mt-16 border-t border-white/10 bg-[radial-gradient(90%_60%_at_15%_0%,#11301F_0%,#050B08_65%)] py-24 sm:py-36">
              <div className="mx-auto max-w-[1400px] px-5 sm:px-8 lg:px-10">
                <Reveal><Kicker n="05">Únete</Kicker></Reveal>
                <Reveal delay={0.05}><Title className="mt-6 max-w-2xl">Tres formas de estar.</Title></Reveal>
                <div className="mt-14 grid gap-4 lg:grid-cols-3">
                  <Reveal className="flex flex-col rounded-3xl border border-white/10 bg-white/[0.03] p-7 sm:p-9">
                    <MessageCircle className="size-6 text-[#E9B44C]" />
                    <h3 className="pe-sans mt-6 text-[26px] leading-tight">Escríbenos por WhatsApp</h3>
                    <p className="mt-3 flex-1 text-[15px] leading-relaxed text-white/60">
                      Dudas sobre qué traer, cómo ayudar o si quieres poner una caja en tu comercio. Te contestamos nosotros.
                    </p>
                    <a href={contactLink('Hola, quiero ayudar en la Navidad Solidaria con la Fundación Gota de Leche.')} target="_blank" rel="noopener noreferrer"
                      className="mt-8 inline-flex min-h-12 items-center justify-center gap-2 rounded-full bg-[#25D366] px-6 text-[15px] font-semibold text-black transition hover:brightness-110">
                      Escribir por WhatsApp
                    </a>
                    {!navidadCampaign.whatsapp && <p className="mt-3 text-[12px]"><Tbd>Número del club por confirmar</Tbd></p>}
                  </Reveal>

                  <Reveal delay={0.06} className="flex flex-col rounded-3xl border border-white/10 bg-white/[0.03] p-7 sm:p-9">
                    <MapPin className="size-6 text-[#E9B44C]" />
                    <h3 className="pe-sans mt-6 text-[26px] leading-tight">Conoce los puntos de recogida</h3>
                    <p className="mt-3 flex-1 text-[15px] leading-relaxed text-white/60">
                      {abiertos} puntos en Pamplona, {navidadDates.longLabel.toLowerCase()}. Mira cuál te pilla más cerca y su horario.
                    </p>
                    <a href="#puntos"
                      className="mt-8 inline-flex min-h-12 items-center justify-center rounded-full border border-white/25 px-6 text-[15px] font-semibold text-white transition hover:border-white hover:bg-white/5">
                      Ver los puntos
                    </a>
                  </Reveal>

                  <Reveal delay={0.12} className="flex flex-col rounded-3xl border border-[#E9B44C]/40 bg-[#E9B44C]/[0.07] p-7 sm:p-9">
                    <p className="font-display text-[44px] leading-none text-[#E9B44C]">{visita.shortLabel}</p>
                    <h3 className="pe-sans mt-6 text-[26px] leading-tight">Acompáñanos a ayudar</h3>
                    <p className="mt-3 text-[15px] leading-relaxed text-white/60">{visita.text}</p>
                    <p className="mt-4 flex-1 text-[14px] text-white/75">
                      {visita.dateLabel}
                      {' · '}{visita.hora ?? <Tbd>hora por confirmar</Tbd>}
                      {' · '}{visita.lugar ?? <Tbd>lugar por confirmar</Tbd>}
                    </p>
                    <a href={contactLink(`Hola, quiero acompañaros el ${visita.dateLabel.toLowerCase()} a ayudar a la Fundación Gota de Leche.`)} target="_blank" rel="noopener noreferrer"
                      className="mt-8 inline-flex min-h-12 items-center justify-center rounded-full bg-[#E9B44C] px-6 text-[15px] font-semibold text-black transition hover:bg-[#F2C468]">
                      Quiero ir el {visita.shortLabel}
                    </a>
                  </Reveal>
                </div>
              </div>
            </section>
          </>
        )}

        {/* ---------------------------- CON QUIÉN --------------------------- */}
        <section aria-labelledby="con-quien" className="border-t border-white/10 py-24">
          <div className="mx-auto flex max-w-[1400px] flex-col items-center gap-8 px-5 text-center sm:px-8 lg:px-10">
            <Reveal><Kicker className="justify-center"><span id="con-quien">Con quién lo hacemos</span></Kicker></Reveal>
            <Reveal delay={0.05}><Logos size="lg" /></Reveal>
            <Reveal delay={0.1}>
              <p className="max-w-xl text-[15px] leading-relaxed text-white/55">
                <Tbd>Texto de la Fundación Gota de Leche: quiénes son, a quién acompañan y qué hacen con lo que se recoge.</Tbd>{' '}
                Rotaract Horizon Pamplona, el club de jóvenes de Rotary en Pamplona, organiza esta recogida junto a la Fundación para que la Navidad llegue también a quien lo tiene más difícil.
              </p>
            </Reveal>
            {gracias && (
              <a href="https://wa.me/" onClick={(e) => { e.currentTarget.href = waLink(shareUrl()); }} target="_blank" rel="noopener noreferrer"
                className="inline-flex min-h-12 items-center rounded-full bg-[#25D366] px-6 font-semibold text-black">Compartir por WhatsApp</a>
            )}
          </div>
        </section>

        {/* ------------------------------- FAQ ------------------------------ */}
        {!gracias && (
          <section id="preguntas" className="scroll-mt-16 border-t border-white/10 py-24">
            <div className="mx-auto grid max-w-[1400px] gap-10 px-5 sm:px-8 lg:grid-cols-12 lg:px-10">
              <div className="lg:col-span-5">
                <Kicker>Preguntas</Kicker>
                <Title className="mt-6">Lo que suele preguntarse.</Title>
              </div>
              <div className="lg:col-span-7">
                {FAQ.map(([q, a]) => (
                  <details key={q} className="group border-b border-white/10 first:border-t">
                    <summary className="flex min-h-14 cursor-pointer list-none items-center justify-between gap-6 py-5 text-[17px] text-white/90 transition hover:text-white [&::-webkit-details-marker]:hidden">
                      {q}
                      <Plus className="size-4 shrink-0 text-white/50 transition duration-300 group-open:rotate-45 group-open:text-white" />
                    </summary>
                    <p className="-mt-2 pb-6 pr-10 text-[15px] leading-relaxed text-white/55">{a}</p>
                  </details>
                ))}
              </div>
            </div>
          </section>
        )}
      </main>

      {/* ------------------------------ FOOTER ----------------------------- */}
      <footer className="overflow-hidden border-t border-white/10 pb-24 lg:pb-0">
        <div className="mx-auto max-w-[1400px] px-5 pt-16 sm:px-8 lg:px-10">
          <p className="pe-sans select-none whitespace-nowrap text-[21vw] font-semibold leading-[0.8] tracking-[-0.06em] lg:text-[18vw] xl:text-[250px]" aria-hidden="true">
            10–20<span style={{ color: GOLD }}>·</span>12<span className="text-white/25">·26</span>
          </p>
          <div className="mt-14 grid gap-10 border-t border-white/10 pt-10 text-[13px] sm:grid-cols-2 lg:grid-cols-4">
            <p className="max-w-[30ch] leading-relaxed text-white/55">{navidadCampaign.name} {navidadCampaign.year}. Una bolsa con lo básico para que la Navidad llegue a todas las casas.</p>
            <FooterCol title="La recogida" links={[[navidadDates.longLabel, '#puntos'], ['Añadir al calendario', '/navidad/evento.ics'], ['Google Calendar', gcal]]} />
            <FooterCol title="La campaña" links={CHAPTERS.map((c) => [c.label, `#${c.id}`] as [string, string])} />
            <FooterCol title="Organiza" links={[['Rotaract Horizon Pamplona', '/'], ['Más proyectos', '/proyectos']]} />
          </div>
          <div className="mt-14 flex flex-col gap-3 border-t border-white/10 py-6 text-[12px] text-white/40 sm:flex-row sm:items-center sm:justify-between">
            <div className="flex items-center gap-4">
              <span className="rounded border border-white/20 px-1.5 py-0.5 font-mono text-[10px] text-white/60">{navidadCampaign.hashtag}</span>
              <Link href="/navidad/privacidad" className="hover:text-white">Privacidad y aviso legal</Link>
            </div>
            <p>© {navidadCampaign.year} {navidadCampaign.organizer} · con la {navidadCampaign.partner}</p>
          </div>
        </div>
      </footer>

      {/* Botón fijo inferior en móvil */}
      {!gracias && (
        <div className={`fixed inset-x-0 bottom-0 z-40 border-t border-white/10 bg-[#050B08]/85 px-5 pb-[max(12px,env(safe-area-inset-bottom))] pt-3 backdrop-blur-xl transition-transform duration-300 lg:hidden ${dockHidden ? 'translate-y-full' : ''}`}>
          <a href="#apuntate" className="flex min-h-12 w-full items-center justify-center rounded-full bg-[#E9B44C] text-[15px] font-semibold text-black">Quiero ayudar</a>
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
    <div className="mt-10 border-t border-white/15 pt-8">
      <p className="max-w-xl text-[16px] leading-relaxed text-white/65">
        {r.texto ?? 'La recogida ha terminado. Estamos contando todo lo recogido: muy pronto, los resultados aquí.'}
      </p>
      {items.length > 0 && (
        <dl className="mt-10 grid grid-cols-2 border-t border-white/10 lg:grid-cols-4">
          {items.map(([k, l], i) => (
            <div key={k} className={`border-white/10 py-8 pr-6 ${i % 2 ? 'border-l pl-6' : ''} ${i > 0 ? 'lg:border-l lg:pl-6' : ''} ${i > 1 ? 'border-t lg:border-t-0' : ''}`}>
              <dt className="font-display text-[44px] leading-none tabular-nums sm:text-[64px]"><CountUp to={r[k]!} /></dt>
              <dd className="mt-4 text-[14px] text-white/55">{l}</dd>
            </div>
          ))}
        </dl>
      )}
    </div>
  );
}

function FooterCol({ title, links }: { title: string; links: [string, string][] }) {
  return (
    <div>
      <p className="text-[11px] uppercase tracking-[0.2em] text-white/35">{title}</p>
      <ul className="mt-4 space-y-2.5">
        {links.map(([l, href]) => (
          <li key={l}>
            <a href={href} {...(href.startsWith('http') ? { target: '_blank', rel: 'noopener noreferrer' } : {})} className="text-white/70 transition hover:text-white">{l}</a>
          </li>
        ))}
      </ul>
    </div>
  );
}
