import type { Metadata } from 'next';
import { AdminCRM } from './AdminCRM';

export const metadata: Metadata = {
  title: { absolute: 'CRM · Navidad Solidaria 2026' },
  robots: { index: false, follow: false },
};

export default function NavidadAdminPage() {
  return <AdminCRM />;
}
