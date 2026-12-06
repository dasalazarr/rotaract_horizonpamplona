import type { Viewport } from 'next';
import '../polio/polio.css';
import './navidad.css';

export const viewport: Viewport = {
  themeColor: '#050B08',
  colorScheme: 'dark',
};

export default function NavidadLayout({ children }: { children: React.ReactNode }) {
  return <div className="polio navidad min-h-screen">{children}</div>;
}
