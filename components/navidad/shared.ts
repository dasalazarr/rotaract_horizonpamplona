import { navidadCampaign } from '@/lib/navidad/config';

const ATTR_KEYS = ['utm_source', 'utm_medium', 'utm_campaign', 'ref'] as const;

/** Guarda UTM y referido de la primera visita para atribuir el registro. */
export function attribution() {
  const params = new URLSearchParams(window.location.search);
  const out: Record<string, string> = {};
  for (const k of ATTR_KEYS) {
    let v = params.get(k);
    try { if (v) sessionStorage.setItem(`navidad_${k}`, v); else v = sessionStorage.getItem(`navidad_${k}`); } catch { /* sin almacenamiento */ }
    if (v) out[k] = v.slice(0, 60);
  }
  return out;
}

/** Enlace compartible: /navidad con UTM y, si lo hay, el código personal de quien invita. */
export function shareUrl(ref?: string | null) {
  const u = new URL('/navidad', window.location.origin);
  u.searchParams.set('utm_source', 'whatsapp');
  u.searchParams.set('utm_medium', ref ? 'referral' : 'share');
  u.searchParams.set('utm_campaign', 'navidad2026');
  if (ref) u.searchParams.set('ref', ref);
  return u.toString();
}

export const waLink = (url: string) => `https://wa.me/?text=${encodeURIComponent(`${navidadCampaign.shareText} ${url}`)}`;
