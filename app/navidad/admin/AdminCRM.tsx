'use client';

import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import Link from 'next/link';
import { Copy, Download, ExternalLink, MessageCircle, RefreshCw, Search } from 'lucide-react';
import { INTERESTS, MODES, MODE_LABELS, navidadCampaign, type CampaignMode, type Punto, type Resultados, type Turno } from '@/lib/navidad/config';

interface Contact {
  id: string; seq: number; nombre: string; whatsapp: string; email: string | null; intereses: string;
  categorias: string | null; punto_id: string | null; turnos: string | null; comercio: string | null; comercio_dir: string | null;
  utm_source: string | null; utm_medium: string | null; referido_por: string | null; ref_code: string;
  estado: 'activo' | 'baja'; baja_token: string; notas: string | null; creado: string;
}
interface Data {
  contacts: Contact[]; referrals: { nombre: string; invitados: number }[]; mode: CampaignMode; resultados: Resultados;
  turnoCounts: Record<string, number>; puntos: Punto[]; turnos: Turno[]; categorias: { id: string; label: string }[]; baseUrl: string;
}

const PRESETS = {
  confirmacion: { label: 'Confirmación', text: 'Hola {nombre}, ¡gracias por sumarte a la Navidad Solidaria con la Fundación Gota de Leche! Tu punto: {punto} ({horario}). Recuerda: productos nuevos o sin abrir, hasta el 20 de diciembre.\n\nInvita a quien quieras con tu enlace: {enlace}\n\nPara no recibir más mensajes: {baja}' },
  recordatorio: { label: 'Recordatorio de cierre', text: 'Hola {nombre}, ¡quedan pocos días! La recogida para la Fundación Gota de Leche cierra el domingo 20 de diciembre. Tu punto: {punto} ({horario}). ¡Gracias!\n\nBaja: {baja}' },
  voluntario: { label: 'Confirmación de turno', text: 'Hola {nombre}, gracias por apuntarte como voluntario en la Navidad Solidaria. Tus turnos: {turnos}. Te confirmamos el punto de encuentro en breve.\n\nBaja: {baja}' },
  gracias: { label: 'Agradecimiento', text: 'Hola {nombre}, ¡lo hemos conseguido! Mira todo lo que hemos entregado a la Fundación Gota de Leche gracias a ti: {web}\n\nBaja: {baja}' },
} as const;
type PresetId = keyof typeof PRESETS;

const split = (s: string | null) => (s ?? '').split(',').filter(Boolean);
const post = (path: string, body: unknown) =>
  fetch(path, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) })
    .then((r) => { if (!r.ok) throw new Error(String(r.status)); return r.json(); });

const input = 'rounded-xl border border-white/15 bg-white/[0.05] px-3.5 py-2.5 text-[15px] text-white outline-none focus:border-[#E9B44C]';
const card = 'rounded-3xl border border-white/10 bg-white/[0.03] p-6';

export function AdminCRM() {
  const [data, setData] = useState<Data | null>(null);
  const [error, setError] = useState('');
  const [preset, setPreset] = useState<PresetId>('confirmacion');
  const [tpl, setTpl] = useState<string>(PRESETS.confirmacion.text);
  const [q, setQ] = useState('');
  const [fInterest, setFInterest] = useState('');
  const [fPunto, setFPunto] = useState('');
  const [fEstado, setFEstado] = useState('activo');
  const [toast, setToast] = useState('');
  const editing = useRef(false);

  const load = useCallback(async () => {
    try {
      const r = await fetch('/api/navidad/admin/contacts', { cache: 'no-store' });
      if (!r.ok) throw new Error(String(r.status));
      setData(await r.json());
      setError('');
    } catch {
      setError('No se pudieron cargar los contactos. ¿Está configurada la base de datos?');
    }
  }, []);

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect
    load();
    const id = setInterval(() => { if (!editing.current) load(); }, 60_000);
    return () => clearInterval(id);
  }, [load]);

  // Cada plantilla guarda su texto editado en el navegador.
  useEffect(() => {
    let saved: string | null = null;
    try { saved = localStorage.getItem(`navidad-tpl-${preset}`); } catch { /* */ }
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setTpl(saved || PRESETS[preset].text);
  }, [preset]);

  useEffect(() => {
    if (!toast) return;
    const t = setTimeout(() => setToast(''), 2000);
    return () => clearTimeout(t);
  }, [toast]);

  const contacts = useMemo(() => data?.contacts ?? [], [data]);
  const puntos = data?.puntos ?? [];
  const turnos = data?.turnos ?? [];
  const active = contacts.filter((c) => c.estado === 'activo');
  const filtered = contacts.filter((c) =>
    (!fEstado || c.estado === fEstado) &&
    (!fInterest || split(c.intereses).includes(fInterest)) &&
    (!fPunto || c.punto_id === fPunto) &&
    (!q || [c.nombre, c.whatsapp, c.email, c.comercio].some((v) => v?.toLowerCase().includes(q.toLowerCase()))));

  const today = new Date().toISOString().slice(0, 10);
  const fromWa = active.filter((c) => c.utm_source === 'whatsapp').length;
  const kpis: [string | number, string][] = [
    [active.length, `personas activas · meta ${navidadCampaign.goal}`],
    [active.filter((c) => new Date(c.creado).toISOString().startsWith(today)).length, 'registros hoy'],
    [active.length ? `${Math.round((fromWa / active.length) * 100)} %` : '–', 'llegan desde WhatsApp'],
    [active.filter((c) => c.referido_por).length, 'llegan por invitación'],
    ...INTERESTS.map((i) => [active.filter((c) => split(c.intereses).includes(i.id)).length, i.label.toLowerCase()] as [number, string]),
    [contacts.length - active.length, 'bajas'],
  ];

  const donors = active.filter((c) => split(c.intereses).includes('donar'));
  const cats = [...(data?.categorias ?? []).map((cat) => [cat.label, donors.filter((c) => split(c.categorias).includes(cat.id)).length] as const),
    ['Sin especificar', donors.filter((c) => !c.categorias).length] as const];
  const maxCat = Math.max(1, ...cats.map(([, n]) => n));

  const waFor = (c: Contact) => {
    const base = data?.baseUrl ?? window.location.origin;
    const p = puntos.find((x) => x.id === c.punto_id);
    const text = tpl
      .replaceAll('{nombre}', c.nombre.split(' ')[0])
      .replaceAll('{punto}', p ? `${p.nombre}, ${p.direccion}` : 'el que prefieras de la web')
      .replaceAll('{horario}', p ? p.horario : 'ver horarios en la web')
      .replaceAll('{turnos}', split(c.turnos).map((id) => turnos.find((t) => t.id === id)).filter(Boolean).map((t) => `${t!.nombre} (${t!.cuando})`).join('; ') || 'pendiente de elegir')
      .replaceAll('{enlace}', `${base}/navidad?ref=${c.ref_code}&utm_source=whatsapp&utm_medium=referral&utm_campaign=navidad2026`)
      .replaceAll('{web}', `${base}/navidad`)
      .replaceAll('{baja}', `${base}/navidad/baja?t=${c.baja_token}`);
    return `https://wa.me/${c.whatsapp.replace('+', '')}?text=${encodeURIComponent(text)}`;
  };

  const setMode = async (mode: CampaignMode) => {
    try { await post('/api/navidad/admin/mode', { mode }); setData((d) => d && { ...d, mode }); setToast(`Fase: ${MODE_LABELS[mode]}`); }
    catch { setToast('No se pudo cambiar la fase'); }
  };
  const toggleEstado = async (c: Contact) => {
    const estado = c.estado === 'activo' ? 'baja' : 'activo';
    await post('/api/navidad/admin/estado', { id: c.id, estado });
    setData((d) => d && { ...d, contacts: d.contacts.map((x) => (x.id === c.id ? { ...x, estado } : x)) });
  };
  const saveNote = async (c: Contact, notas: string) => {
    editing.current = false;
    if ((c.notas ?? '') === notas) return;
    try {
      await post('/api/navidad/admin/notas', { id: c.id, notas });
      setData((d) => d && { ...d, contacts: d.contacts.map((x) => (x.id === c.id ? { ...x, notas } : x)) });
      setToast('Nota guardada');
    } catch { setToast('No se pudo guardar'); }
  };
  const saveResultados = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    editing.current = false;
    try { await post('/api/navidad/admin/resultados', Object.fromEntries(new FormData(e.currentTarget))); setToast('Resultados guardados'); load(); }
    catch { setToast('No se pudieron guardar'); }
  };
  const copyPhones = async () => {
    const phones = filtered.filter((c) => c.estado === 'activo').map((c) => c.whatsapp).join('\n');
    try { await navigator.clipboard.writeText(phones); setToast('Teléfonos copiados'); } catch { window.prompt('Copia los teléfonos:', phones); }
  };

  return (
    <div className="min-h-screen bg-[#050B08] text-white">
      <header className="sticky top-0 z-20 border-b border-white/10 bg-[#050B08]/85 backdrop-blur-xl">
        <div className="mx-auto flex max-w-7xl items-center justify-between gap-4 px-5 py-4">
          <div>
            <p className="text-xs uppercase tracking-[0.2em] text-[#E9B44C]">CRM</p>
            <h1 className="font-display text-2xl">Navidad Solidaria 2026</h1>
          </div>
          <div className="flex gap-2">
            <button type="button" onClick={load} className="polio-glass inline-flex items-center gap-2 rounded-full px-4 py-2 text-sm"><RefreshCw className="size-4" /> Actualizar</button>
            <Link href="/navidad" target="_blank" className="polio-glass inline-flex items-center gap-2 rounded-full px-4 py-2 text-sm"><ExternalLink className="size-4" /> Ver la web</Link>
          </div>
        </div>
      </header>

      <main className="mx-auto grid max-w-7xl grid-cols-[minmax(0,1fr)] gap-6 px-5 py-8">
        {error && <p className="rounded-2xl border border-[#FF8A7A]/40 bg-[#FF8A7A]/10 p-4 text-[#FFC2B8]" role="alert">{error}</p>}

        <section className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-5" aria-label="Resumen">
          {kpis.map(([n, l]) => (
            <div key={l} className="rounded-2xl border border-white/10 bg-white/[0.03] p-4">
              <p className="font-display text-4xl text-[#E9B44C] tabular-nums">{n}</p>
              <p className="mt-1 text-xs text-white/55">{l}</p>
            </div>
          ))}
        </section>

        <section className="grid min-w-0 gap-6 lg:grid-cols-3">
          <div className={card}>
            <h2 className="text-lg font-semibold">Fase de la campaña</h2>
            <p className="mt-1 text-sm text-white/55">Cambia la web y la miniatura de WhatsApp. En «Gracias» se cierra el formulario y se muestran los resultados.</p>
            <div className="mt-4 flex flex-wrap gap-2" role="radiogroup" aria-label="Fase">
              {MODES.map((m) => (
                <button key={m} type="button" role="radio" aria-checked={data?.mode === m} onClick={() => setMode(m)}
                  className={`rounded-full border px-4 py-2 text-sm font-semibold transition ${data?.mode === m ? 'border-[#E9B44C] bg-[#E9B44C] text-black' : 'border-white/15 text-white/70 hover:border-white/40'}`}>
                  {MODE_LABELS[m]}
                </button>
              ))}
            </div>
            <h3 className="mt-8 text-sm font-semibold text-white/80">Embajadores</h3>
            <ol className="mt-2 space-y-1.5 text-sm text-white/70">
              {data?.referrals.length ? data.referrals.map((r, i) => (
                <li key={i} className="flex justify-between"><span>{i + 1}. {r.nombre}</span><span className="tabular-nums text-[#E9B44C]">{r.invitados}</span></li>
              )) : <li className="text-white/45">Todavía nadie ha traído registros con su enlace.</li>}
            </ol>
          </div>

          <div className={card}>
            <h2 className="text-lg font-semibold">Puntos y turnos</h2>
            <p className="mt-1 text-sm text-white/55">Se editan en <code className="text-[#F2C468]">lib/navidad/config.ts</code>.</p>
            <ul className="mt-4 space-y-2 text-sm">
              {puntos.map((p) => (
                <li key={p.id} className="flex justify-between gap-3">
                  <span className={p.estado === 'abierto' ? '' : 'text-white/45'}>{p.nombre}{p.estado !== 'abierto' && ` · ${p.estado}`}</span>
                  <span className="tabular-nums text-white/60">{active.filter((c) => c.punto_id === p.id).length} donantes</span>
                </li>
              ))}
            </ul>
            <ul className="mt-5 space-y-2 border-t border-white/10 pt-4 text-sm">
              {turnos.map((t) => {
                const n = data?.turnoCounts[t.id] ?? 0;
                return (
                  <li key={t.id} className="flex justify-between gap-3">
                    <span className={t.activo ? '' : 'text-white/45'}>{t.nombre}<br /><span className="text-white/45">{t.cuando}</span></span>
                    <span className={`tabular-nums ${n >= t.plazas ? 'font-semibold text-[#FF8A7A]' : 'text-white/60'}`}>{n}/{t.plazas}</span>
                  </li>
                );
              })}
            </ul>
          </div>

          <div className={card}>
            <h2 className="text-lg font-semibold">Qué van a traer</h2>
            <div className="mt-4 space-y-2.5 text-sm">
              {cats.map(([l, n]) => (
                <div key={l} className="grid grid-cols-[130px_1fr_28px] items-center gap-3">
                  <span className="text-white/70">{l}</span>
                  <span className="h-2 rounded-full bg-white/10"><span className="block h-2 rounded-full bg-[#E9B44C]" style={{ width: `${(n / maxCat) * 100}%` }} /></span>
                  <span className="text-right tabular-nums">{n}</span>
                </div>
              ))}
            </div>
          </div>
        </section>

        <section className="grid min-w-0 gap-6 lg:grid-cols-2">
          <form key={JSON.stringify(data?.resultados ?? {})} onSubmit={saveResultados} onFocus={() => { editing.current = true; }} className={card}>
            <h2 className="text-lg font-semibold">Resultados</h2>
            <p className="mt-1 text-sm text-white/55">Se muestran en la web en la fase «Gracias». Deja en blanco lo que no quieras mostrar.</p>
            <div className="mt-4 grid grid-cols-2 gap-3 sm:grid-cols-4">
              {(['cajas', 'kilos', 'familias', 'voluntarios'] as const).map((k) => (
                <label key={k} className="text-xs capitalize text-white/60">{k}
                  <input name={k} type="number" min={0} inputMode="numeric" defaultValue={data?.resultados[k] ?? ''} className={`${input} mt-1 w-full`} />
                </label>
              ))}
            </div>
            <label className="mt-3 block text-xs text-white/60">Mensaje de agradecimiento
              <textarea name="texto" rows={2} maxLength={400} defaultValue={data?.resultados.texto ?? ''} className={`${input} mt-1 w-full resize-y`} />
            </label>
            <button type="submit" className="mt-4 rounded-full bg-[#E9B44C] px-5 py-2.5 text-sm font-semibold text-black">Guardar resultados</button>
          </form>

          <div className={card}>
            <h2 className="text-lg font-semibold">Mensaje para WhatsApp</h2>
            <p className="mt-1 text-sm text-white/55">
              Variables: {['{nombre}', '{punto}', '{horario}', '{turnos}', '{enlace}', '{web}', '{baja}'].map((v) => <code key={v} className="mr-1 text-[#F2C468]">{v}</code>)}
            </p>
            <select value={preset} onChange={(e) => setPreset(e.target.value as PresetId)} className={`${input} mt-4`} aria-label="Plantilla">
              {Object.entries(PRESETS).map(([id, p]) => <option key={id} value={id}>{p.label}</option>)}
            </select>
            <textarea
              value={tpl} rows={6}
              onChange={(e) => { setTpl(e.target.value); try { localStorage.setItem(`navidad-tpl-${preset}`, e.target.value); } catch { /* */ } }}
              className={`${input} mt-3 w-full resize-y leading-relaxed`} aria-label="Plantilla del mensaje"
            />
          </div>
        </section>

        <section className="rounded-3xl border border-white/10 bg-white/[0.03] p-4 sm:p-6">
          <div className="flex flex-wrap items-center gap-2">
            <label className="relative min-w-[220px] flex-1">
              <Search className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-white/40" />
              <input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Buscar nombre, teléfono, correo o comercio" aria-label="Buscar" className={`${input} w-full pl-9`} />
            </label>
            <select value={fInterest} onChange={(e) => setFInterest(e.target.value)} className={input} aria-label="Forma de ayudar">
              <option value="">Todas las formas de ayudar</option>
              {INTERESTS.map((i) => <option key={i.id} value={i.id}>{i.label}</option>)}
            </select>
            <select value={fPunto} onChange={(e) => setFPunto(e.target.value)} className={input} aria-label="Punto">
              <option value="">Todos los puntos</option>
              {puntos.map((p) => <option key={p.id} value={p.id}>{p.nombre}</option>)}
            </select>
            <select value={fEstado} onChange={(e) => setFEstado(e.target.value)} className={input} aria-label="Estado">
              <option value="activo">Activos</option><option value="baja">Bajas</option><option value="">Todos</option>
            </select>
          </div>

          <div className="mt-4 flex flex-wrap items-center gap-2">
            <span className="text-sm text-white/55">{filtered.length} de {contacts.length} contactos</span>
            <span className="flex-1" />
            <button type="button" onClick={copyPhones} className="polio-glass inline-flex items-center gap-2 rounded-full px-4 py-2 text-sm"><Copy className="size-4" /> Copiar teléfonos filtrados</button>
            <a href="/api/navidad/admin/contacts.csv" className="inline-flex items-center gap-2 rounded-full bg-[#E9B44C] px-4 py-2 text-sm font-semibold text-black"><Download className="size-4" /> Exportar CSV</a>
          </div>

          <div className="mt-4 overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="text-[11px] uppercase tracking-wider text-white/45">
                <tr>{['Nombre', 'WhatsApp', 'Ayuda', 'Punto · trae', 'Turnos / comercio', 'Fuente', 'Notas', ''].map((h) => <th key={h} className="border-b border-white/10 px-2 py-3 font-medium">{h}</th>)}</tr>
              </thead>
              <tbody>
                {filtered.map((c) => {
                  const p = puntos.find((x) => x.id === c.punto_id);
                  const trae = split(c.categorias).map((id) => data?.categorias.find((x) => x.id === id)?.label ?? id).join(', ');
                  return (
                    <tr key={c.id} className={`border-b border-white/[0.06] align-top ${c.estado === 'baja' ? 'text-white/35' : ''}`}>
                      <td className="px-2 py-3"><p className="font-medium">{c.nombre}</p>{c.email && <p className="text-white/45">{c.email}</p>}</td>
                      <td className="px-2 py-3 tabular-nums whitespace-nowrap">{c.whatsapp}</td>
                      <td className="px-2 py-3">{split(c.intereses).map((i) => <span key={i} className="mr-1 mb-1 inline-block rounded-full bg-[#E9B44C]/15 px-2 py-0.5 text-xs text-[#F2C468]">{INTERESTS.find((x) => x.id === i)?.label ?? i}</span>)}</td>
                      <td className="px-2 py-3">{p ? <p>{p.nombre}</p> : <span className="text-white/35">—</span>}{trae && <p className="text-xs text-white/45">{trae}</p>}</td>
                      <td className="px-2 py-3 text-xs text-white/70">
                        {split(c.turnos).map((id) => { const t = turnos.find((x) => x.id === id); return t ? <p key={id}>{t.nombre} · {t.cuando}</p> : null; })}
                        {c.comercio && <p><strong className="text-white">{c.comercio}</strong><br />{c.comercio_dir}</p>}
                      </td>
                      <td className="px-2 py-3 text-white/60">{[c.utm_source || 'directo', c.utm_medium].filter(Boolean).join(' / ')}{c.referido_por ? ' · invitado' : ''}</td>
                      <td className="px-2 py-3">
                        <input defaultValue={c.notas ?? ''} placeholder="Añadir nota" aria-label={`Nota sobre ${c.nombre}`}
                          onFocus={() => { editing.current = true; }} onBlur={(e) => saveNote(c, e.target.value)}
                          className="w-full min-w-[160px] rounded-lg border border-transparent bg-transparent px-2 py-1 outline-none hover:border-white/15 focus:border-[#E9B44C] focus:bg-white/[0.05]" />
                      </td>
                      <td className="px-2 py-3 whitespace-nowrap text-right">
                        {c.estado === 'activo' && (
                          <a href={waFor(c)} target="_blank" rel="noopener noreferrer" className="mr-1.5 inline-flex items-center gap-1.5 rounded-full bg-[#25D366] px-3 py-1.5 text-xs font-semibold text-[#062B14]">
                            <MessageCircle className="size-3.5" /> WhatsApp
                          </a>
                        )}
                        <button type="button" onClick={() => toggleEstado(c)} className="rounded-full border border-white/15 px-3 py-1.5 text-xs hover:border-white/40">
                          {c.estado === 'activo' ? 'Dar de baja' : 'Reactivar'}
                        </button>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
            {!filtered.length && <p className="py-10 text-center text-white/45">{data ? 'No hay contactos con estos filtros.' : 'Cargando…'}</p>}
          </div>
        </section>
      </main>

      {toast && <div role="status" className="fixed bottom-6 left-1/2 z-50 -translate-x-1/2 rounded-full bg-white px-5 py-2.5 text-sm font-medium text-black">{toast}</div>}
    </div>
  );
}
