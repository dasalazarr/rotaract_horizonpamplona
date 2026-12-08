import { Cormorant_Garamond, Lora } from 'next/font/google';

/** Tipografías del cartel: serif cálida para titulares y cuerpo legible. */
export const display = Cormorant_Garamond({
  subsets: ['latin'],
  weight: ['500', '600', '700'],
  style: ['normal', 'italic'],
  variable: '--font-nv-display',
  display: 'swap',
});

export const body = Lora({
  subsets: ['latin'],
  weight: ['400', '500', '600'],
  variable: '--font-nv-body',
  display: 'swap',
});
