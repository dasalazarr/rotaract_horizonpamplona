import type { Metadata } from 'next';
import Link from 'next/link';
import { contactLink, navidadCampaign } from '@/lib/navidad/config';

export const metadata: Metadata = {
  title: { absolute: 'Privacidad · Navidad Solidaria 2026' },
  robots: { index: false },
};

const H = ({ children }: { children: React.ReactNode }) => <h2 className="mt-10 mb-3 text-xl font-semibold text-white">{children}</h2>;

const WhatsApp = () => (
  <a href={contactLink('Hola, tengo una consulta sobre privacidad.')} target="_blank" rel="noopener noreferrer" className="underline underline-offset-2 hover:text-white">
    WhatsApp ({navidadCampaign.whatsappLabel})
  </a>
);

export default function NavidadPrivacyPage() {
  return (
    <main className="mx-auto max-w-3xl px-5 sm:px-8 py-20 text-white/75 leading-relaxed">
      <Link href="/navidad" className="text-sm text-[#F2C468] hover:text-white">← Volver a la campaña</Link>
      <h1 className="mt-6 font-display text-5xl sm:text-6xl text-white">Privacidad y aviso legal</h1>

      <H>Responsable del tratamiento</H>
      <p>Rotaract Horizon Pamplona. Contacto para privacidad: <WhatsApp />.</p>

      <H>Qué datos tratamos</H>
      <p>Nombre, número de WhatsApp, correo electrónico (opcional), formas de ayudar elegidas, lo que piensas donar y el punto de recogida elegido, los turnos de voluntariado y, si ofreces un local, el nombre y la dirección del comercio. También el origen de la visita (parámetros de campaña) y la fecha y versión del consentimiento. Guardamos un identificador cifrado de la IP como prueba del consentimiento, no la IP en claro.</p>

      <H>Para qué</H>
      <p>Organizar la recogida solidaria de Navidad 2026 con La Gota de Leche Pamplona (puntos de recogida, turnos de voluntariado y comunicación de resultados) y escribirte sobre ella por WhatsApp y, si lo facilitas, por correo.</p>
      <p className="mt-3">Si compartes tu enlace personal de invitación, la vista previa de ese enlace muestra tu nombre de pila a quienes lo reciban. No se muestra ningún otro dato.</p>

      <H>Legitimación</H>
      <p>Tu consentimiento expreso (art. 6.1.a RGPD), que puedes retirar en cualquier momento sin que afecte a la licitud del tratamiento anterior.</p>

      <H>Destinatarios</H>
      <p>No cedemos datos a terceros. La Gota de Leche Pamplona no recibe ningún dato. Los proveedores técnicos actúan como encargados del tratamiento con contrato conforme al art. 28 RGPD: Vercel (alojamiento) y Neon (base de datos, región UE).</p>

      <H>Conservación</H>
      <p>Hasta que te des de baja o, como máximo, 12 meses desde el final de la campaña.</p>

      <H>Tus derechos</H>
      <p>
        Acceso, rectificación, supresión, oposición, limitación y portabilidad escribiendo por <WhatsApp />. Puedes darte de baja respondiendo BAJA por WhatsApp
        o con el enlace de cada mensaje. Si consideras que no hemos atendido tus derechos, puedes reclamar ante la{' '}
        <a href="https://www.aepd.es/" target="_blank" rel="noopener noreferrer" className="underline underline-offset-2 hover:text-white">Agencia Española de Protección de Datos</a>.
      </p>

      <H>Cookies</H>
      <p>Esta página no usa cookies de análisis ni de publicidad. Solo guarda en tu navegador, durante la sesión, el origen de la visita para atribuir el registro.</p>

      <H>Aviso legal y marcas</H>
      <p>Rotaract es una marca de Rotary International y se usa conforme a sus normas de identidad visual. El nombre de la Fundación Gota de Leche se usa con su autorización.</p>
    </main>
  );
}
