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
  const hasMoreThanFour = displayCategories.length > 4;
  const hasMoreThanEight = displayCategories.length > 8;

  return (
    <section className="py-12 sm:py-16 lg:py-20 bg-[#FCFAF7]">
      <div className="max-w-[1440px] mx-auto px-4 sm:px-6 lg:px-10">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-8 lg:mb-10">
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

        {/* Mobile: 2-row compact cards + horizontal scroll when > 4 | Desktop: smaller cards, max 2 rows + horizontal scroll when > 8 */}
        <div
          className={`grid gap-3.5 sm:gap-5 lg:gap-6 ${
            hasMoreThanFour
              ? 'grid-rows-2 grid-flow-col auto-cols-[46%] sm:auto-cols-[31%] overflow-x-auto snap-x snap-mandatory pb-2 -mx-4 px-4 sm:-mx-6 sm:px-6 [scrollbar-width:none] [-ms-overflow-style:none] [&::-webkit-scrollbar]:hidden'
              : 'grid-cols-2'
          } ${
            hasMoreThanEight
              ? 'lg:grid-rows-2 lg:grid-flow-col lg:auto-cols-[23%] lg:overflow-x-auto lg:snap-x lg:snap-mandatory lg:pb-2 lg:mx-0 lg:px-0'
              : 'lg:grid-rows-none lg:grid-flow-row lg:grid-cols-4 lg:overflow-visible lg:pb-0 lg:mx-0 lg:px-0'
          }`}
        >
          {displayCategories.map((cat, idx) => (
            <motion.div
              key={cat.id}
              initial={{ opacity: 0, y: 18 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true, amount: 'some' }}
              transition={{ duration: 0.45, delay: idx * 0.05, ease: [0.22, 1, 0.36, 1] }}
              className="snap-start"
            >
              <Link to={`/collections/${cat.slug}`} className="group block">
                <div className="relative aspect-[4/4.2] lg:aspect-square w-full overflow-hidden rounded-[8px] bg-[#E9DFD1]/50 mb-2.5">
                  <img
                    src={cat.image}
                    alt={cat.name}
                    loading="lazy"
                    className="w-full h-full object-cover transition-transform duration-700 group-hover:scale-105"
                  />
                  <div className="absolute inset-0 bg-[#111111]/0 group-hover:bg-[#111111]/5 transition-colors duration-300" />
                </div>
                <div className="flex items-center justify-between border-b border-[#C5B6A5]/60 pb-2 group-hover:border-[#111111] transition-colors">
                  <h3 className="font-serif text-lg sm:text-xl text-[#292622] group-hover:text-[#111111] transition-colors truncate pr-2">
                    {cat.name}
                  </h3>
                  <ArrowRight className="w-4 h-4 stroke-[1.5] text-[#292622]/70 group-hover:text-[#111111] group-hover:translate-x-1 transition-all shrink-0" />
                </div>
              </Link>
            </motion.div>
          ))}
        </div>
      </div>
    </section>
  );
}
