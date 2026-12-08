import { navidadCampaign, navidadDates } from '@/lib/navidad/config';
import { getSiteUrl } from '@/lib/site-url';

export const dynamic = 'force-static';

/** Día (AAAAMMDD) en hora de Madrid, con desplazamiento opcional. */
function day(iso: string, plus = 0) {
  const d = new Date(new Date(iso).toLocaleString('en-US', { timeZone: 'Europe/Madrid' }));
  d.setDate(d.getDate() + plus);
  return `${d.getFullYear()}${String(d.getMonth() + 1).padStart(2, '0')}${String(d.getDate()).padStart(2, '0')}`;
}

export function GET() {
  const url = `${getSiteUrl()}/navidad`;
  const stamp = new Date().toISOString().replace(/[-:]/g, '').replace(/\.\d{3}/, '');
  // Evento de día completo durante toda la recogida, con aviso la víspera del cierre.
  const ics = [
    'BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//Rotaract Horizon Pamplona//Navidad 2026//ES', 'CALSCALE:GREGORIAN',
    'BEGIN:VEVENT', 'UID:navidad-2026@horizonpamplona', `DTSTAMP:${stamp}`,
    `DTSTART;VALUE=DATE:${day(navidadDates.start)}`, `DTEND;VALUE=DATE:${day(navidadDates.end, 1)}`,
    `SUMMARY:Recogida solidaria de Navidad · ${navidadCampaign.partner}`,
    `DESCRIPTION:Lleva tu donación (valor máximo 25 €) en Paseo de Buztintxuri, 20 (31012 Pamplona) antes del 23 de diciembre. Más info: ${url}`,
    `URL:${url}`,
    'BEGIN:VALARM', 'ACTION:DISPLAY', 'DESCRIPTION:Queda poco para el cierre de la recogida solidaria', 'TRIGGER;RELATED=END:-P1DT4H', 'END:VALARM',
    'END:VEVENT', 'END:VCALENDAR',
  ].join('\r\n');
  return new Response(ics, {
    headers: { 'Content-Type': 'text/calendar; charset=utf-8', 'Content-Disposition': 'attachment; filename="navidad-solidaria-2026.ics"' },
  });
}
