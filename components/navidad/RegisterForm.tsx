'use client';

import { useEffect, useRef, useState } from 'react';
import { ArrowUpRight, Check, Copy, MapPin } from 'lucide-react';
import { CATEGORIAS, INTERESTS, PUNTOS, TURNOS, type InterestId } from '@/lib/navidad/config';
import { copyText, useToast } from '@/components/polio/shared';
import { attribution, shareUrl, waLink } from './shared';

interface Result {
  nombre: string;
  ref: string | null;
  intereses: string[];
  punto: { nombre: string; direccion: string; horario: string; maps: string } | null;
  turnos: string[];
}

const FIELDS = ['intereses', 'punto_id', 'turnos', 'comercio', 'comercio_dir', 'nombre', 'whatsapp', 'email', 'consent'] as const;

const inputCls =
  'w-full rounded-xl border border-white/15 bg-white/[0.04] px-4 py-3.5 text-[16px] text-white placeholder:text-white/30 outline-none transition focus:border-[#E9B44C] focus:bg-white/[0.07] aria-[invalid=true]:border-[#FF8A7A]';
const legendCls = 'mb-3 text-[13px] font-medium text-white/80';

function Err({ msg }: { msg?: string }) {
  return msg ? <p className="mt-2 text-[13px] text-[#FF8A7A]">{msg}</p> : null;
}

/** Casilla con aspecto de pastilla (opciones múltiples cortas). */
function Chip({ name, value, checked, onChange, children }: { name: string; value: string; checked: boolean; onChange: (v: boolean) => void; children: React.ReactNode }) {
  return (
    <label className={`inline-flex min-h-11 cursor-pointer items-center gap-2 rounded-full border px-4 py-2 text-[14px] transition ${checked ? 'border-[#E9B44C] bg-[#E9B44C]/15 text-white' : 'border-white/15 text-white/70 hover:border-white/35'}`}>
      <input type="checkbox" name={name} value={value} checked={checked} onChange={(e) => onChange(e.target.checked)} className="sr-only" />
      <span className={`grid size-4 place-items-center rounded-full border ${checked ? 'border-[#E9B44C] bg-[#E9B44C] text-black' : 'border-white/30'}`}>
        {checked && <Check className="size-3" strokeWidth={3} />}
      </span>
      {children}
    </label>
  );
}

/** Opción con detalle (punto de recogida o turno). */
function Option({ type, name, value, disabled, title, detail, note, noteTone }: {
  type: 'radio' | 'checkbox'; name: string; value: string; disabled?: boolean; title: string; detail: string; note?: string; noteTone?: 'ok' | 'off';
}) {
  return (
    <label className={`group flex gap-3 rounded-2xl border border-white/12 p-4 transition has-[:checked]:border-[#E9B44C] has-[:checked]:bg-[#E9B44C]/10 ${disabled ? 'cursor-not-allowed opacity-45' : 'cursor-pointer hover:border-white/30'}`}>
      <input type={type} name={name} value={value} disabled={disabled} className="mt-1 size-4 shrink-0 accent-[#E9B44C]" />
      <span className="min-w-0">
        <span className="block text-[15px] text-white">{title}</span>
        <span className="mt-0.5 block text-[13px] leading-snug text-white/50">{detail}</span>
        {note && <span className={`mt-1 block text-[12px] font-medium ${noteTone === 'off' ? 'text-[#FF8A7A]' : 'text-[#E9B44C]'}`}>{note}</span>}
      </span>
    </label>
  );
}

export function RegisterForm({ turnoCounts }: { turnoCounts: Record<string, number> }) {
  const [intereses, setIntereses] = useState<Set<string>>(new Set(['donar']));
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [msg, setMsg] = useState('');
  const [sending, setSending] = useState(false);
  const [done, setDone] = useState<Result | null>(null);
  const loadedAt = useRef(0);
  const thanksRef = useRef<HTMLDivElement>(null);
  const { toast, node } = useToast();

  useEffect(() => { loadedAt.current = Date.now(); }, []);
  // «Elegir turno» / «Ofrecer mi local» desde otras secciones preseleccionan la opción.
  useEffect(() => {
    const onPick = (e: Event) => {
      const v = (e as CustomEvent<InterestId>).detail;
      setIntereses((s) => new Set(s).add(v));
    };
    window.addEventListener('navidad:pick', onPick);
    return () => window.removeEventListener('navidad:pick', onPick);
  }, []);
  useEffect(() => { if (done) thanksRef.current?.focus(); }, [done]);

  const toggle = (id: string, on: boolean) => setIntereses((s) => { const n = new Set(s); if (on) n.add(id); else n.delete(id); return n; });

  async function onSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setErrors({}); setMsg('');
    const fd = new FormData(e.currentTarget);
    const payload = {
      nombre: fd.get('nombre'), whatsapp: fd.get('whatsapp'), email: fd.get('email'),
      intereses: [...intereses], categorias: fd.getAll('categorias'), punto_id: fd.get('punto_id'),
      turnos: fd.getAll('turnos'), comercio: fd.get('comercio'), comercio_dir: fd.get('comercio_dir'),
      consent: fd.get('consent') === 'on', website: fd.get('website'), formLoadedAt: loadedAt.current, ...attribution(),
    };
    setSending(true);
    try {
      const r = await fetch('/api/navidad/register', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(payload) });
      const d = await r.json();
      if (!r.ok) {
        setErrors(d.errors ?? {});
        setMsg(d.error ?? 'No se pudo enviar. Inténtalo de nuevo.');
        const first = FIELDS.find((f) => d.errors?.[f]);
        if (first) document.getElementById(`nv-f-${first}`)?.scrollIntoView({ block: 'center', behavior: 'smooth' });
        return;
      }
      setDone(d);
      window.dispatchEvent(new CustomEvent('navidad:registered'));
    } catch {
      setMsg('Sin conexión. Revisa tu red e inténtalo de nuevo.');
    } finally {
      setSending(false);
    }
  }

  if (done) {
    const myUrl = shareUrl(done.ref);
    return (
      <div ref={thanksRef} tabIndex={-1} className="rounded-[28px] border border-[#E9B44C]/30 bg-[#0E1A14] p-6 outline-none sm:p-10">
        {node}
        <p className="text-[11px] uppercase tracking-[0.22em] text-[#E9B44C]">Ya estás dentro</p>
        <h3 className="font-display mt-3 text-[40px] leading-[1.02] text-white sm:text-[52px]">¡Gracias, {done.nombre}!</h3>

        {done.punto && (
          <div className="mt-8 border-t border-white/10 pt-6">
            <p className="text-[11px] uppercase tracking-[0.18em] text-white/40">Tu punto de recogida</p>
            <p className="mt-2 text-[18px] text-white">{done.punto.nombre}</p>
            <p className="text-[15px] text-white/60">{done.punto.direccion} · {done.punto.horario}</p>
            <div className="mt-4 flex flex-wrap gap-x-6 gap-y-2 text-[14px]">
              <a href={done.punto.maps} target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-1.5 border-b border-white/25 pb-0.5 text-white/80 hover:text-white"><MapPin className="size-3.5" />Cómo llegar</a>
              <a href="/navidad/evento.ics" className="inline-flex items-center gap-1.5 border-b border-white/25 pb-0.5 text-white/80 hover:text-white">Recordatorio en el calendario <ArrowUpRight className="size-3.5" /></a>
            </div>
          </div>
        )}
        {done.turnos.length > 0 && (
          <div className="mt-6 border-t border-white/10 pt-6">
            <p className="text-[11px] uppercase tracking-[0.18em] text-white/40">Tus turnos</p>
            <ul className="mt-2 space-y-1 text-[15px] text-white/85">{done.turnos.map((t) => <li key={t}>{t}</li>)}</ul>
            <p className="mt-2 text-[13px] text-white/45">Te confirmaremos por WhatsApp el punto de encuentro.</p>
          </div>
        )}
        {done.intereses.includes('punto') && (
          <p className="mt-6 border-t border-white/10 pt-6 text-[15px] text-white/70">Te llamaremos en los próximos días para preparar tu punto de recogida.</p>
        )}

        <div className="mt-8 border-t border-white/10 pt-6">
          <p className="text-[16px] text-white/80">Ahora lo más útil: <strong className="text-white">invita a 3 personas</strong>. Tu enlace lleva tu nombre.</p>
          <div className="mt-5 flex flex-col gap-3 sm:flex-row">
            <a href={waLink(myUrl)} target="_blank" rel="noopener noreferrer" className="inline-flex min-h-12 items-center justify-center rounded-full bg-[#25D366] px-6 font-semibold text-black transition hover:brightness-110">Invitar por WhatsApp</a>
            <button type="button" onClick={() => copyText(myUrl, toast)} className="inline-flex min-h-12 items-center justify-center gap-2 rounded-full border border-white/20 px-6 text-white/85 transition hover:border-white/50 hover:text-white"><Copy className="size-4" />Copiar mi enlace</button>
          </div>
        </div>
      </div>
    );
  }

  return (
    <form onSubmit={onSubmit} noValidate className="relative grid gap-8 rounded-[28px] border border-white/10 bg-white/[0.03] p-5 sm:p-10">
      <fieldset id="nv-f-intereses">
        <legend className={legendCls}>¿Cómo quieres ayudar?</legend>
        <div className="flex flex-wrap gap-2">
          {INTERESTS.map((i) => (
            <Chip key={i.id} name="intereses" value={i.id} checked={intereses.has(i.id)} onChange={(on) => toggle(i.id, on)}>{i.label}</Chip>
          ))}
        </div>
        <Err msg={errors.intereses} />
      </fieldset>

      {intereses.has('donar') && (
        <div className="grid gap-7 rounded-2xl bg-white/[0.03] p-4 sm:p-6">
          <fieldset>
            <legend className={legendCls}>¿Qué vas a traer? <span className="font-normal text-white/40">(opcional)</span></legend>
            <CategoryChips />
          </fieldset>
          <fieldset id="nv-f-punto_id">
            <legend className={legendCls}>¿A qué punto lo llevarás?</legend>
            <div className="grid gap-2 sm:grid-cols-2">
              {PUNTOS.map((p) => (
                <Option key={p.id} type="radio" name="punto_id" value={p.id} disabled={p.estado !== 'abierto'} title={p.nombre}
                  detail={`${p.direccion} · ${p.horario}`} note={p.estado === 'abierto' ? undefined : p.estado === 'lleno' ? 'Lleno' : 'Cerrado'} noteTone="off" />
              ))}
            </div>
            <Err msg={errors.punto_id} />
          </fieldset>
        </div>
      )}

      {intereses.has('voluntariado') && (
        <fieldset id="nv-f-turnos" className="rounded-2xl bg-white/[0.03] p-4 sm:p-6">
          <legend className={`${legendCls} float-left w-full`}>¿En qué turnos puedes?</legend>
          <div className="clear-both grid gap-2 sm:grid-cols-2">
            {TURNOS.filter((t) => t.activo).map((t) => {
              const libres = Math.max(0, t.plazas - (turnoCounts[t.id] ?? 0));
              return (
                <Option key={t.id} type="checkbox" name="turnos" value={t.id} disabled={!libres} title={t.nombre} detail={t.cuando}
                  note={libres ? (libres === 1 ? 'Queda 1 plaza' : `Quedan ${libres} plazas`) : 'Completo'} noteTone={libres ? 'ok' : 'off'} />
              );
            })}
          </div>
          <Err msg={errors.turnos} />
        </fieldset>
      )}

      {intereses.has('punto') && (
        <div className="grid gap-5 rounded-2xl bg-white/[0.03] p-4 sm:grid-cols-2 sm:p-6">
          <div id="nv-f-comercio">
            <label htmlFor="nv-comercio" className={legendCls + ' block'}>Comercio o entidad</label>
            <input id="nv-comercio" name="comercio" autoComplete="organization" maxLength={100} className={inputCls} aria-invalid={Boolean(errors.comercio)} />
            <Err msg={errors.comercio} />
          </div>
          <div id="nv-f-comercio_dir">
            <label htmlFor="nv-comercio-dir" className={legendCls + ' block'}>Dirección</label>
            <input id="nv-comercio-dir" name="comercio_dir" autoComplete="street-address" maxLength={160} className={inputCls} aria-invalid={Boolean(errors.comercio_dir)} />
            <Err msg={errors.comercio_dir} />
          </div>
          <p className="text-[13px] text-white/45 sm:col-span-2">Te llamaremos para confirmarlo antes de publicarlo en esta página.</p>
        </div>
      )}

      <div className="grid gap-5 sm:grid-cols-2">
        <div id="nv-f-nombre">
          <label htmlFor="nv-nombre" className={legendCls + ' block'}>Nombre</label>
          <input id="nv-nombre" name="nombre" autoComplete="given-name" required maxLength={80} className={inputCls} aria-invalid={Boolean(errors.nombre)} />
          <Err msg={errors.nombre} />
        </div>
        <div id="nv-f-whatsapp">
          <label htmlFor="nv-whatsapp" className={legendCls + ' block'}>WhatsApp</label>
          <input id="nv-whatsapp" name="whatsapp" type="tel" inputMode="tel" autoComplete="tel" placeholder="612 345 678" required className={inputCls} aria-invalid={Boolean(errors.whatsapp)} />
          <Err msg={errors.whatsapp} />
        </div>
        <div id="nv-f-email" className="sm:col-span-2">
          <label htmlFor="nv-email" className={legendCls + ' block'}>Correo <span className="font-normal text-white/40">(opcional)</span></label>
          <input id="nv-email" name="email" type="email" autoComplete="email" maxLength={120} className={inputCls} aria-invalid={Boolean(errors.email)} />
          <Err msg={errors.email} />
        </div>
      </div>

      <div className="absolute -left-[9999px] size-px overflow-hidden" aria-hidden="true">
        <label htmlFor="nv-website">No rellenes este campo</label>
        <input id="nv-website" name="website" tabIndex={-1} autoComplete="off" />
      </div>

      <div id="nv-f-consent">
        <label className="flex cursor-pointer items-start gap-3 text-[14px] leading-relaxed text-white/70">
          <input type="checkbox" name="consent" required className="mt-1 size-4 shrink-0 accent-[#E9B44C]" />
          <span>Acepto que Rotaract Horizon Pamplona trate mis datos para organizar esta recogida y escribirme sobre ella por WhatsApp y correo. Puedo darme de baja cuando quiera.</span>
        </label>
        <Err msg={errors.consent} />
        <p className="mt-3 text-[12px] leading-relaxed text-white/35">
          Responsable: Rotaract Horizon Pamplona. Finalidad: organizar la Navidad Solidaria 2026 con la Fundación Gota de Leche. Legitimación: tu consentimiento.
          No cedemos tus datos. Más información en la <a href="/navidad/privacidad" className="underline underline-offset-2 hover:text-white">política de privacidad</a>.
        </p>
      </div>

      <div>
        <button type="submit" disabled={sending} className="inline-flex min-h-14 w-full items-center justify-center rounded-full bg-[#E9B44C] px-8 text-[16px] font-semibold text-black transition hover:bg-[#F2C468] disabled:opacity-60 sm:w-auto">
          {sending ? 'Enviando…' : 'Me apunto'}
        </button>
        {msg && <p role="alert" className="mt-3 text-[14px] text-[#FF8A7A]">{msg}</p>}
      </div>
    </form>
  );
}

function CategoryChips() {
  const [sel, setSel] = useState<Set<string>>(new Set());
  return (
    <div className="flex flex-wrap gap-2">
      {CATEGORIAS.map((c) => (
        <Chip key={c.id} name="categorias" value={c.id} checked={sel.has(c.id)}
          onChange={(on) => setSel((s) => { const n = new Set(s); if (on) n.add(c.id); else n.delete(c.id); return n; })}>{c.label}</Chip>
      ))}
    </div>
  );
}
