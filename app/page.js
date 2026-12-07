import { getPublicSiteData } from '../lib/db';
import { HomeClient } from '../components/HomeClient';

export const dynamic = 'force-dynamic';

export default async function HomePage() {
  const initialData = await getPublicSiteData();
  return <HomeClient initialData={initialData} />;
}
