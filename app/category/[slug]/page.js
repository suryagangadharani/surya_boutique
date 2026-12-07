import { getCategoryPageData } from '../../../lib/db';
import { CategoryGalleryClient } from '../../../components/CategoryGalleryClient';

export const dynamic = 'force-dynamic';

export async function generateMetadata({ params }) {
  const { slug } = await params;
  const data = await getCategoryPageData(slug);
  const title = data.category
    ? `${data.category.name} | Surya Boutique`
    : 'Collection | Surya Boutique';
  return {
    title,
    description: `Browse royal ${data.category?.name || 'bridal'} designs crafted by Surya Boutique, Jangareddygudem.`,
  };
}

export default async function CategoryPage({ params }) {
  const { slug } = await params;
  const data = await getCategoryPageData(slug);
  return (
    <CategoryGalleryClient
      category={data.category}
      designs={data.designs}
      categories={data.categories}
      settings={data.settings}
    />
  );
}
