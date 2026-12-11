/**
 * NAVIDAD SOLIDARIA 2026 · FUNDACIÓN GOTA DE LECHE — datos editables
 *
 * Fechas, puntos de recogida, turnos y textos compartidos. Cambiar aquí, no en los componentes.
 * Lo marcado «POR CONFIRMAR» hay que validarlo con la Fundación antes de difundir el enlace.
 * PRD: docs/PRD-navidad-gota-de-leche.md (repositorio raíz).
 */

export const navidadCampaign = {
  name: 'Navidad Solidaria',
  year: 2026,
  partner: 'La Gota de Leche Pamplona',
  organizer: 'Rotaract Horizon Pamplona',
  partnerDescription: 'asociación benéfica sin ánimo de lucro que apoya a las familias de la comarca en situación de vulnerabilidad',
  maxValue: '25 €', // valor máximo de los productos donados (flyer)
  siteLabel: 'rotaract-horizonpamplona.vercel.app',
  hashtag: '#NavidadGotaDeLeche',
  goal: 200, // personas apuntadas
  counterThreshold: 20, // por debajo, el contador invita en lugar de mostrar la cifra
  shareText:
    'Recogida solidaria: esta Navidad, cada gesto cuenta. Dona pañales, champú, peines, perfumes o productos del hogar para La Gota de Leche Pamplona antes del 23 de diciembre. Mira qué llevar y dónde:',
  // Sube la versión si cambias la miniatura: WhatsApp la cachea por URL.
  ogVersion: 'v3',
  // POR CONFIRMAR: Bizum o cuenta de la Fundación para donar dinero. null = no se muestra.
  donationUrl: null as string | null,
  // Móvil del club para «Escríbenos», con prefijo y sin espacios ni «+». null = no se muestra.
  whatsapp: '34600378159' as string | null,
  whatsappLabel: '+34 600 378 159',
  whatsappMessage: 'Quisiera colaborar con Rotaract y la Fundación Gota de Leche 🎁',
};

// Visita al almacén de la asociación (opcional; no figura en el cartel). null = no se muestra.
export const visita = null as null | { dateLabel: string; shortLabel: string; hora: string | null; lugar: string | null; text: string };

/** Enlace a WhatsApp del club con un mensaje ya escrito. */
export const contactLink = (text: string) =>
  `https://wa.me/${navidadCampaign.whatsapp ?? ''}?text=${encodeURIComponent(text)}`;

// Fuente: cartel oficial. Fecha límite 23 de diciembre.
export const navidadDates = {
  start: '2026-12-08T09:00:00+01:00', // ya abierta al publicar
  end: '2026-12-23T23:59:00+01:00', // último día para entregar
  endLabel: '23 de diciembre',
  rangeLabel: 'hasta el 23 dic',
  longLabel: 'Hasta el 23 de diciembre',
};

// Punto de recogida (cartel oficial).
export const lugarRecogida = {
  nombre: 'Punto de recogida',
  calle: 'Paseo de Buztintxuri, 20',
  cp: '31012 Pamplona',
  direccion: 'Paseo de Buztintxuri, 20, 31012 Pamplona',
};

export type CampaignMode = 'convocatoria' | 'recogida' | 'gracias';
export const MODES: CampaignMode[] = ['convocatoria', 'recogida', 'gracias'];
export const MODE_LABELS: Record<CampaignMode, string> = {
  convocatoria: 'Convocatoria',
  recogida: 'Recogida abierta',
  gracias: 'Gracias / resultados',
};

export const INTERESTS = [
  { id: 'donar', label: 'Donar' },
  { id: 'voluntariado', label: 'Voluntariado' },
  { id: 'punto', label: 'Ser punto de recogida' },
  { id: 'difundir', label: 'Difundir' },
] as const;
export type InterestId = (typeof INTERESTS)[number]['id'];

// Fuente: cartel oficial — «¿Qué puedes donar?».
export const CATEGORIAS = [
  { id: 'panales', label: 'Pañales', text: '' },
  { id: 'champu-infantil', label: 'Champú infantil', text: '' },
  { id: 'champu-adultos', label: 'Champú para adultos', text: '' },
  { id: 'peines', label: 'Peines', text: '' },
  { id: 'perfumes', label: 'Perfumes', text: '' },
  { id: 'hogar', label: 'Productos para el hogar', text: 'Limpieza, higiene, etc.' },
] as const;

export type PuntoEstado = 'abierto' | 'lleno' | 'cerrado';
export interface Punto { id: string; nombre: string; direccion: string; horario: string; estado: PuntoEstado }

export const PUNTOS: Punto[] = [
  { id: 'p1', nombre: lugarRecogida.nombre, direccion: lugarRecogida.direccion, horario: 'Hasta el 23 de diciembre', estado: 'abierto' },
];

export interface Turno { id: string; nombre: string; cuando: string; plazas: number; activo: boolean }

// POR CONFIRMAR: turnos y plazas. Un turno con todas las plazas ocupadas deja de poder elegirse.
export const TURNOS: Turno[] = [
  { id: 't1', nombre: 'Recogida en los puntos', cuando: 'Sáb 12 dic · 10:00–14:00', plazas: 6, activo: true },
  { id: 't2', nombre: 'Recogida en los puntos', cuando: 'Sáb 19 dic · 10:00–14:00', plazas: 6, activo: true },
  { id: 't3', nombre: 'Clasificación y empaquetado', cuando: 'Lun 21 dic · 17:00–20:00', plazas: 10, activo: true },
  { id: 't4', nombre: 'Entrega a la Fundación', cuando: 'Mar 22 dic · 10:00–13:00', plazas: 6, activo: true },
];

export const mapsUrl = (direccion: string) =>
  `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(direccion)}`;

export const CONSENT_VERSION = 'v1-2026-12-04';

export interface Resultados { cajas?: number; kilos?: number; familias?: number; voluntarios?: number; texto?: string }
