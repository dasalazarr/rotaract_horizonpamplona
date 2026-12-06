import { MetadataRoute } from 'next';
import { getSiteUrl } from '@/lib/site-url';

export default function robots(): MetadataRoute.Robots {
  const baseUrl = getSiteUrl();

  return {
    rules: [
      {
        userAgent: '*',
        // La miniatura de WhatsApp debe poder leerse aunque /api/ esté bloqueado.
        allow: ['/', '/api/polio/og', '/api/navidad/og'],
        disallow: ['/miembros', '/api/', '/polio/admin', '/polio/baja', '/navidad/admin', '/navidad/baja'],
      },
    ],
    sitemap: `${baseUrl}/sitemap.xml`,
  };
}
