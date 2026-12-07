import HeroSection from '../components/home/HeroSection';
import ShopByCategory from '../components/home/ShopByCategory';
import SignatureCollectionsSection from '../components/home/SignatureCollectionsSection';
import NewArrivalsSection from '../components/home/NewArrivalsSection';
import WhyChooseUsSection from '../components/home/WhyChooseUsSection';
import DyeableSection from '../components/home/DyeableSection';
import AccessoriesShowcase from '../components/home/AccessoriesShowcase';
import TestimonialsSection from '../components/home/TestimonialsSection';
import BrandStorySection from '../components/home/BrandStorySection';
import { usePageMeta } from '../hooks/usePageMeta';

export default function HomePage() {
  usePageMeta(
    '',
    'Discover premium fabrics, intricate laces, essential linings, and curated tailoring accessories at U & A Creations by Angel Rose.'
  );

  return (
    <main>
      <HeroSection />
      <ShopByCategory />
      <SignatureCollectionsSection />
      <NewArrivalsSection />
      <WhyChooseUsSection />
      <DyeableSection />
      <AccessoriesShowcase />
      <TestimonialsSection />
      <BrandStorySection />
    </main>
  );
}
