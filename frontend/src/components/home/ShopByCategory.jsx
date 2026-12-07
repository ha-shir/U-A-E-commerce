import { useMemo } from 'react';
import { Link } from 'react-router-dom';
import { motion } from 'framer-motion';
import { ArrowRight } from 'lucide-react';
import { useStore } from '../../context/StoreContext';

export default function ShopByCategory() {
  const { liveCategories } = useStore();

  const displayCategories = useMemo(() => {
    if (!liveCategories?.length) return [];
    const ORDER = { lace: 1, laces: 1, lining: 2, fabrics: 3, accessories: 4 };
    const IMAGE_MAP = {
      lace: '/images/cat-laces.jpg',
      laces: '/images/cat-laces.jpg',
      lining: '/images/cat-lining.jpg',
      fabrics: '/images/cat-fabrics.jpg',
      fabric: '/images/cat-fabrics.jpg',
      accessories: '/images/cat-accessories.jpg',
      accessory: '/images/cat-accessories.jpg',
    };
    return [...liveCategories]
      .sort((a, b) => {
        const oa = a.displayOrder || ORDER[a.slug?.toLowerCase()] || 99;
        const ob = b.displayOrder || ORDER[b.slug?.toLowerCase()] || 99;
        if (oa !== ob) return oa - ob;
        return (a.name || '').localeCompare(b.name || '');
      })
      .map((cat) => {
        const slugKey = cat.slug?.toLowerCase();
        return {
          id: cat._id || cat.slug,
          slug: cat.slug,
          name: cat.name,
          image: cat.image?.url || IMAGE_MAP[slugKey] || '/images/cat-fabrics.jpg',
        };
      });
  }, [liveCategories]);
  return (
    <section className="py-16 sm:py-20 lg:py-24 bg-[#FCFAF7]">
      <div className="max-w-[1440px] mx-auto px-4 sm:px-6 lg:px-10">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-10 lg:mb-12">
          <div>
            <p className="text-[11px] uppercase tracking-[0.22em] text-[#651728] font-semibold mb-2">
              Curated Departments
            </p>
            <h2 className="font-serif text-3xl sm:text-4xl lg:text-[42px] text-[#292622] font-normal">
              Shop by Category
            </h2>
          </div>
          <p className="text-xs sm:text-sm text-[#292622]/70 max-w-sm">
            Explore foundational textiles, intricate borders, interior linings, and studio finishes.
          </p>
        </div>

        {/* Mobile/Tablet: Horizontal side-scroll | Desktop: 4-column grid */}
        <div className="flex lg:grid lg:grid-cols-4 gap-4 sm:gap-6 lg:gap-7 overflow-x-auto lg:overflow-visible snap-x snap-mandatory pb-2 lg:pb-0 -mx-4 px-4 sm:-mx-6 sm:px-6 lg:mx-0 lg:px-0 [scrollbar-width:none] [-ms-overflow-style:none] [&::-webkit-scrollbar]:hidden">
          {displayCategories.map((cat, idx) => (
            <motion.div
              key={cat.id}
              initial={{ opacity: 0, y: 22 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true, amount: 'some' }}
              transition={{ duration: 0.48, delay: idx * 0.07, ease: [0.22, 1, 0.36, 1] }}
              className="w-[62vw] sm:w-[44vw] md:w-[32vw] lg:w-auto shrink-0 snap-start"
            >
              <Link to={`/collections/${cat.slug}`} className="group block">
                <div className="relative aspect-[3/4] w-full overflow-hidden rounded-[8px] bg-[#E9DFD1]/50 mb-3.5">
                  <img
                    src={cat.image}
                    alt={cat.name}
                    loading="lazy"
                    className="w-full h-full object-cover transition-transform duration-700 group-hover:scale-105"
                  />
                  <div className="absolute inset-0 bg-[#111111]/0 group-hover:bg-[#111111]/5 transition-colors duration-300" />
                </div>
                <div className="flex items-center justify-between border-b border-[#C5B6A5]/60 pb-2.5 group-hover:border-[#111111] transition-colors">
                  <h3 className="font-serif text-xl sm:text-2xl text-[#292622] group-hover:text-[#111111] transition-colors">
                    {cat.name}
                  </h3>
                  <ArrowRight className="w-4 h-4 stroke-[1.5] text-[#292622]/70 group-hover:text-[#111111] group-hover:translate-x-1 transition-all" />
                </div>
              </Link>
            </motion.div>
          ))}
        </div>
      </div>
    </section>
  );
}
