import { redirect } from 'next/navigation';
import { admin } from '../../lib/auth';
import { AdminDashboardClient } from '../../components/AdminDashboardClient';

export const dynamic = 'force-dynamic';

export const metadata = {
  title: 'Design Studio Admin | Surya Boutique',
};

export default async function AdminPage() {
  const isAdmin = await admin();
  if (!isAdmin) {
    redirect('/admin/login');
  }

  return <AdminDashboardClient />;
}
