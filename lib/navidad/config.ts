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
  partner: 'Fundación Gota de Leche',
  organizer: 'Rotaract Horizon Pamplona',
  hashtag: '#NavidadGotaDeLeche',
  goal: 200, // personas apuntadas
  counterThreshold: 20, // por debajo, el contador invita en lugar de mostrar la cifra
  shareText:
    'Esta Navidad recogemos alimentación infantil, higiene, juguetes y ropa de abrigo para la Fundación Gota de Leche (Pamplona, 10–20 dic). Mira qué llevar y dónde:',
  // Sube la versión si cambias la miniatura: WhatsApp la cachea por URL.
  ogVersion: 'v2',
  // POR CONFIRMAR: Bizum o cuenta de la Fundación para donar dinero. null = no se muestra.
  donationUrl: null as string | null,
  // POR CONFIRMAR: móvil del club para «Escríbenos», con prefijo y sin espacios ni «+» (p. ej. '34612345678').
  // null = el botón abre WhatsApp para elegir contacto y se marca como pendiente.
  whatsapp: null as string | null,
};

// Día en que vamos a la Fundación a ayudar y en el que invitamos a acompañarnos.
// POR CONFIRMAR: hora y lugar exactos.
export const visita = {
  dateLabel: 'Martes 15 de diciembre',
  shortLabel: '15 dic',
  hora: null as string | null,
  lugar: null as string | null,
  text: 'Vamos a la Fundación Gota de Leche a echar una mano: clasificar lo recogido y preparar los lotes con su equipo.',
};

/** Enlace a WhatsApp del club con un mensaje ya escrito. */
export const contactLink = (text: string) =>
  `https://wa.me/${navidadCampaign.whatsapp ?? ''}?text=${encodeURIComponent(text)}`;

// POR CONFIRMAR: fechas de la recogida.
export const navidadDates = {
  start: '2026-12-10T10:00:00+01:00', // apertura de los puntos
  end: '2026-12-20T20:00:00+01:00', // último día para entregar
  rangeLabel: '10–20 dic',
  longLabel: 'Del 10 al 20 de diciembre',
  milestones: [
    { date: 'Jue 10 dic', text: 'Abren los puntos de recogida.' },
    { date: 'Mar 15 dic', text: 'Vamos a ayudar a la Fundación. Acompáñanos.' },
    { date: 'Dom 20 dic', text: 'Último día para entregar donaciones.' },
    { date: 'Lun 21 dic', text: 'Clasificación y empaquetado con voluntarios.' },
    { date: 'Mar 22 dic', text: 'Entrega a la Fundación Gota de Leche.' },
  ],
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

// POR CONFIRMAR con la Fundación: qué se recoge.
export const CATEGORIAS = [
  { id: 'alimentacion', label: 'Alimentación infantil', text: 'Leche de continuación, papillas y potitos.' },
  { id: 'higiene', label: 'Higiene del bebé', text: 'Pañales (tallas 3 a 6), toallitas, gel y crema.' },
  { id: 'juguetes', label: 'Juguetes nuevos', text: 'Para 0 a 12 años, en su caja.' },
  { id: 'abrigo', label: 'Ropa de abrigo nueva', text: 'Gorros, guantes, bufandas y pijamas, con etiqueta.' },
] as const;

// POR CONFIRMAR con la Fundación.
export const URGENTE = 'Pañales talla 5 y leche de continuación.';
export const ACEPTAMOS = [
  'Productos nuevos o sin abrir.',
  'Alimentos con caducidad posterior a marzo de 2027.',
  'Juguetes en su caja y adecuados a la edad.',
  'Ropa nueva, con etiqueta.',
];
export const NO_ACEPTAMOS = [
  'Productos abiertos, usados o caducados.',
  'Ropa de segunda mano.',
  'Juguetes bélicos o con piezas pequeñas para menores de 3 años.',
  'Alimentos caseros, frescos o que necesiten frío.',
];

export type PuntoEstado = 'abierto' | 'lleno' | 'cerrado';
export interface Punto { id: string; nombre: string; direccion: string; horario: string; estado: PuntoEstado }

// POR CONFIRMAR: puntos reales. Para cerrar o marcar como lleno un punto, cambia `estado` y publica.
export const PUNTOS: Punto[] = [
  { id: 'p1', nombre: 'Punto 1 · por confirmar', direccion: 'Dirección por confirmar, Pamplona', horario: 'L–V 17:00–20:00 · S 10:00–14:00', estado: 'abierto' },
  { id: 'p2', nombre: 'Punto 2 · por confirmar', direccion: 'Dirección por confirmar, Pamplona', horario: 'L–S 10:00–14:00', estado: 'abierto' },
  { id: 'p3', nombre: 'Punto 3 · por confirmar', direccion: 'Dirección por confirmar, Pamplona', horario: 'En horario comercial', estado: 'abierto' },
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
