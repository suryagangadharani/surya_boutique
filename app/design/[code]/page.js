import { getDesignDetailsData } from '../../../lib/db';
import { formatDesignCode } from '../../../lib/defaults';
import { DesignDetailsClient } from '../../../components/DesignDetailsClient';

export const dynamic = 'force-dynamic';

export async function generateMetadata({ params }) {
  const { code } = await params;
  const data = await getDesignDetailsData(code);
  if (!data.design) {
    return {
      title: 'Design Not Found | Surya Boutique',
    };
  }
  const designCode = formatDesignCode(data.design);
  return {
    title: `${data.design.title} (${designCode}) | Surya Boutique`,
    description:
      data.design.description ||
      `${data.design.category} embroidery design ${designCode} from Surya Boutique, Jangareddygudem.`,
  };
}

export default async function DesignDetailsPage({ params }) {
  const { code } = await params;
  const data = await getDesignDetailsData(code);
  return (
    <DesignDetailsClient
      design={data.design}
      relatedDesigns={data.relatedDesigns}
      categories={data.categories}
      settings={data.settings}
    />
  );
}
