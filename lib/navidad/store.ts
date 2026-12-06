import { randomBytes, randomUUID } from 'node:crypto';
import { promises as fs } from 'node:fs';
import path from 'node:path';
import { neon } from '@neondatabase/serverless';
import { CONSENT_VERSION, type CampaignMode, type Resultados } from './config';

/**
 * Almacén de la Navidad Solidaria. Mismo esquema que la campaña de la polio:
 * - Producción (Vercel): Postgres en Neon, vía DATABASE_URL (tablas navidad_*).
 * - Desarrollo sin DATABASE_URL: archivo JSON en .data/navidad.json (ignorado por git).
 */

export interface Contact {
  id: string;
  seq: number;
  nombre: string;
  whatsapp: string;
  email: string | null;
  intereses: string; // separados por comas
  categorias: string | null; // qué va a traer, separadas por comas
  punto_id: string | null;
  turnos: string | null; // ids de turno, separados por comas
  comercio: string | null;
  comercio_dir: string | null;
  utm_source: string | null;
  utm_medium: string | null;
  utm_campaign: string | null;
  ref_code: string;
  referido_por: string | null;
  fase_registro: CampaignMode;
  consent_at: string;
  consent_version: string;
  consent_ip_hash: string | null;
  estado: 'activo' | 'baja';
  baja_token: string;
  notas: string | null;
  creado: string;
  actualizado: string;
}

export interface NewContact {
  nombre: string;
  whatsapp: string;
  email: string | null;
  intereses: string[];
  categorias: string[];
  punto_id: string | null;
  turnos: string[];
  comercio: string | null;
  comercio_dir: string | null;
  utm_source: string | null;
  utm_medium: string | null;
  utm_campaign: string | null;
  ref: string | null;
  ipHash: string | null;
}

export interface Referral { nombre: string; ref_code: string; invitados: number }

interface Store {
  getMode(): Promise<CampaignMode>;
  setMode(m: CampaignMode): Promise<void>;
  getResultados(): Promise<Resultados>;
  setResultados(r: Resultados): Promise<void>;
  count(): Promise<number>;
  /** Voluntarios activos por turno. */
  turnoCounts(): Promise<Record<string, number>>;
  byWhatsapp(whatsapp: string): Promise<Contact | null>;
  upsert(c: NewContact): Promise<Contact & { created: boolean }>;
  byRef(code: string): Promise<Contact | null>;
  unsubscribe(token: string): Promise<Contact | null>;
  setEstado(id: string, estado: 'activo' | 'baja'): Promise<void>;
  setNotas(id: string, notas: string | null): Promise<void>;
  all(): Promise<Contact[]>;
  referrals(): Promise<Referral[]>;
}

const code = (n: number) => randomBytes(n * 2).toString('base64url').replace(/[-_]/g, '').slice(0, n);
const token = () => randomBytes(18).toString('base64url');
export const splitList = (s: string | null | undefined) => (s ?? '').split(',').filter(Boolean);
const merge = (a: string | null, b: string[]) => [...new Set([...splitList(a), ...b])].join(',') || null;
const parseResultados = (s: string | undefined): Resultados => { try { return JSON.parse(s ?? '{}'); } catch { return {}; } };

/* ---------------------------------- Neon ---------------------------------- */

function neonStore(url: string): Store {
  const sql = neon(url);
  let ready: Promise<unknown> | null = null;
  const init = () =>
    (ready ??= (async () => {
      await sql`CREATE TABLE IF NOT EXISTS navidad_contacts (
        id UUID PRIMARY KEY,
        seq SERIAL UNIQUE,
        nombre TEXT NOT NULL,
        whatsapp TEXT NOT NULL UNIQUE,
        email TEXT,
        intereses TEXT NOT NULL,
        categorias TEXT,
        punto_id TEXT,
        turnos TEXT,
        comercio TEXT,
        comercio_dir TEXT,
        utm_source TEXT, utm_medium TEXT, utm_campaign TEXT,
        ref_code TEXT NOT NULL UNIQUE,
        referido_por UUID,
        fase_registro TEXT NOT NULL,
        consent_at TIMESTAMPTZ NOT NULL,
        consent_version TEXT NOT NULL,
        consent_ip_hash TEXT,
        estado TEXT NOT NULL DEFAULT 'activo',
        baja_token TEXT NOT NULL UNIQUE,
        notas TEXT,
        creado TIMESTAMPTZ NOT NULL DEFAULT now(),
        actualizado TIMESTAMPTZ NOT NULL DEFAULT now()
      )`;
      await sql`CREATE TABLE IF NOT EXISTS navidad_settings (key TEXT PRIMARY KEY, value TEXT NOT NULL)`;
      await sql`INSERT INTO navidad_settings (key, value) VALUES ('mode', 'convocatoria'), ('resultados', '{}') ON CONFLICT DO NOTHING`;
    })().catch((e) => { ready = null; throw e; }));

  const one = async (rows: Promise<Record<string, unknown>[]>) => ((await rows)[0] as unknown as Contact | undefined) ?? null;
  const setting = async (key: string) => (await sql`SELECT value FROM navidad_settings WHERE key = ${key}`)[0]?.value as string | undefined;

  const store: Store = {
    async getMode() { await init(); return ((await setting('mode')) as CampaignMode) ?? 'convocatoria'; },
    async setMode(m) { await init(); await sql`UPDATE navidad_settings SET value = ${m} WHERE key = 'mode'`; },
    async getResultados() { await init(); return parseResultados(await setting('resultados')); },
    async setResultados(r) { await init(); await sql`UPDATE navidad_settings SET value = ${JSON.stringify(r)} WHERE key = 'resultados'`; },
    async count() {
      await init();
      return (await sql`SELECT COUNT(*)::int AS n FROM navidad_contacts WHERE estado = 'activo'`)[0].n as number;
    },
    async turnoCounts() {
      await init();
      const rows = await sql`SELECT t AS id, COUNT(*)::int AS n FROM navidad_contacts,
        unnest(string_to_array(COALESCE(turnos, ''), ',')) AS t
        WHERE estado = 'activo' AND t <> '' GROUP BY t`;
      return Object.fromEntries(rows.map((r) => [r.id as string, r.n as number]));
    },
    async byWhatsapp(w) { await init(); return one(sql`SELECT * FROM navidad_contacts WHERE whatsapp = ${w}`); },
    async upsert(c) {
      await init();
      const existing = await store.byWhatsapp(c.whatsapp);
      if (existing) {
        const updated = await one(sql`UPDATE navidad_contacts SET
          nombre = ${c.nombre}, email = COALESCE(${c.email}, email),
          intereses = ${merge(existing.intereses, c.intereses)},
          categorias = ${merge(existing.categorias, c.categorias)},
          punto_id = COALESCE(${c.punto_id}, punto_id),
          turnos = ${merge(existing.turnos, c.turnos)},
          comercio = COALESCE(${c.comercio}, comercio), comercio_dir = COALESCE(${c.comercio_dir}, comercio_dir),
          consent_at = now(), consent_version = ${CONSENT_VERSION}, consent_ip_hash = ${c.ipHash},
          estado = 'activo', actualizado = now()
          WHERE id = ${existing.id} RETURNING *`);
        return { ...(updated as Contact), created: false };
      }
      const referrer = c.ref ? await one(sql`SELECT id FROM navidad_contacts WHERE ref_code = ${c.ref}`) : null;
      const mode = await store.getMode();
      const created = await one(sql`INSERT INTO navidad_contacts
        (id, nombre, whatsapp, email, intereses, categorias, punto_id, turnos, comercio, comercio_dir,
         utm_source, utm_medium, utm_campaign, ref_code, referido_por, fase_registro,
         consent_at, consent_version, consent_ip_hash, baja_token)
        VALUES (${randomUUID()}, ${c.nombre}, ${c.whatsapp}, ${c.email}, ${c.intereses.join(',')},
          ${c.categorias.join(',') || null}, ${c.punto_id}, ${c.turnos.join(',') || null}, ${c.comercio}, ${c.comercio_dir},
          ${c.utm_source}, ${c.utm_medium}, ${c.utm_campaign}, ${code(6)}, ${referrer?.id ?? null}, ${mode},
          now(), ${CONSENT_VERSION}, ${c.ipHash}, ${token()})
        RETURNING *`);
      return { ...(created as Contact), created: true };
    },
    async byRef(ref) { await init(); return one(sql`SELECT * FROM navidad_contacts WHERE ref_code = ${ref}`); },
    async unsubscribe(t) {
      await init();
      return one(sql`UPDATE navidad_contacts SET estado = 'baja', actualizado = now() WHERE baja_token = ${t} RETURNING *`);
    },
    async setEstado(id, estado) {
      await init();
      await sql`UPDATE navidad_contacts SET estado = ${estado}, actualizado = now() WHERE id = ${id}`;
    },
    async setNotas(id, notas) {
      await init();
      await sql`UPDATE navidad_contacts SET notas = ${notas}, actualizado = now() WHERE id = ${id}`;
    },
    async all() {
      await init();
      return (await sql`SELECT * FROM navidad_contacts ORDER BY creado DESC`) as unknown as Contact[];
    },
    async referrals() {
      await init();
      return (await sql`SELECT r.nombre, r.ref_code, COUNT(c.id)::int AS invitados
        FROM navidad_contacts c JOIN navidad_contacts r ON r.id = c.referido_por
        GROUP BY r.id ORDER BY invitados DESC LIMIT 20`) as Referral[];
    },
  };
  return store;
}

/* ------------------------------ Archivo local ----------------------------- */

interface FileData { mode: CampaignMode; resultados: Resultados; seq: number; contacts: Contact[] }

function fileStore(): Store {
  const file = path.join(process.cwd(), '.data', 'navidad.json');
  let queue: Promise<unknown> = Promise.resolve();

  const read = async (): Promise<FileData> => {
    try { return { resultados: {}, ...JSON.parse(await fs.readFile(file, 'utf8')) }; }
    catch { return { mode: 'convocatoria', resultados: {}, seq: 0, contacts: [] }; }
  };
  const write = async (d: FileData) => {
    await fs.mkdir(path.dirname(file), { recursive: true });
    await fs.writeFile(file, JSON.stringify(d, null, 2));
  };
  // Serializa las escrituras para no perder registros simultáneos.
  const mutate = <T>(fn: (d: FileData) => T): Promise<T> => {
    const run = queue.then(async () => { const d = await read(); const r = fn(d); await write(d); return r; });
    queue = run.catch(() => {});
    return run;
  };
  const now = () => new Date().toISOString();
  const find = async (pred: (c: Contact) => boolean) => (await read()).contacts.find(pred) ?? null;

  return {
    getMode: async () => (await read()).mode,
    setMode: (m) => mutate((d) => { d.mode = m; }),
    getResultados: async () => (await read()).resultados,
    setResultados: (r) => mutate((d) => { d.resultados = r; }),
    count: async () => (await read()).contacts.filter((c) => c.estado === 'activo').length,
    turnoCounts: async () => {
      const out: Record<string, number> = {};
      for (const c of (await read()).contacts) if (c.estado === 'activo') for (const t of splitList(c.turnos)) out[t] = (out[t] ?? 0) + 1;
      return out;
    },
    byWhatsapp: (w) => find((c) => c.whatsapp === w),
    upsert: (c) => mutate((d) => {
      const existing = d.contacts.find((x) => x.whatsapp === c.whatsapp);
      if (existing) {
        Object.assign(existing, {
          nombre: c.nombre, email: c.email ?? existing.email,
          intereses: merge(existing.intereses, c.intereses), categorias: merge(existing.categorias, c.categorias),
          punto_id: c.punto_id ?? existing.punto_id, turnos: merge(existing.turnos, c.turnos),
          comercio: c.comercio ?? existing.comercio, comercio_dir: c.comercio_dir ?? existing.comercio_dir,
          consent_at: now(), consent_version: CONSENT_VERSION, consent_ip_hash: c.ipHash,
          estado: 'activo', actualizado: now(),
        });
        return { ...existing, created: false };
      }
      const referrer = c.ref ? d.contacts.find((x) => x.ref_code === c.ref) : undefined;
      const contact: Contact = {
        id: randomUUID(), seq: ++d.seq, nombre: c.nombre, whatsapp: c.whatsapp, email: c.email,
        intereses: c.intereses.join(','), categorias: c.categorias.join(',') || null, punto_id: c.punto_id,
        turnos: c.turnos.join(',') || null, comercio: c.comercio, comercio_dir: c.comercio_dir,
        utm_source: c.utm_source, utm_medium: c.utm_medium, utm_campaign: c.utm_campaign,
        ref_code: code(6), referido_por: referrer?.id ?? null, fase_registro: d.mode,
        consent_at: now(), consent_version: CONSENT_VERSION, consent_ip_hash: c.ipHash,
        estado: 'activo', baja_token: token(), notas: null, creado: now(), actualizado: now(),
      };
      d.contacts.push(contact);
      return { ...contact, created: true };
    }),
    byRef: (ref) => find((c) => c.ref_code === ref),
    unsubscribe: (t) => mutate((d) => {
      const c = d.contacts.find((x) => x.baja_token === t);
      if (c) { c.estado = 'baja'; c.actualizado = now(); }
      return c ?? null;
    }),
    setEstado: (id, estado) => mutate((d) => {
      const c = d.contacts.find((x) => x.id === id);
      if (c) { c.estado = estado; c.actualizado = now(); }
    }),
    setNotas: (id, notas) => mutate((d) => {
      const c = d.contacts.find((x) => x.id === id);
      if (c) { c.notas = notas; c.actualizado = now(); }
    }),
    all: async () => [...(await read()).contacts].sort((a, b) => b.creado.localeCompare(a.creado)),
    referrals: async () => {
      const { contacts } = await read();
      const counts = new Map<string, number>();
      for (const c of contacts) if (c.referido_por) counts.set(c.referido_por, (counts.get(c.referido_por) ?? 0) + 1);
      return [...counts].map(([id, invitados]) => {
        const r = contacts.find((c) => c.id === id)!;
        return { nombre: r.nombre, ref_code: r.ref_code, invitados };
      }).sort((a, b) => b.invitados - a.invitados).slice(0, 20);
    },
  };
}

let instance: Store | null = null;
export function navidadStore(): Store {
  if (instance) return instance;
  const url = process.env.DATABASE_URL ?? process.env.POSTGRES_URL;
  if (url) return (instance = neonStore(url));
  if (process.env.VERCEL) throw new Error('DATABASE_URL no configurada: conecta Neon en Vercel.');
  return (instance = fileStore());
}
