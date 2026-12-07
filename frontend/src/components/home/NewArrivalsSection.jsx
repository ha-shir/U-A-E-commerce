import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { motion } from 'framer-motion';
import { ArrowRight } from 'lucide-react';
import { apiRequest, cachedApiRequest, getCachedData, setCachedData } from '../../services/api';
import ProductCard, { ProductCardSkeleton } from '../product/ProductCard';

const HOME_NEW_ARRIVALS_CACHE_KEY = '__home_new_arrivals__';

export default function NewArrivalsSection() {
  const [items, setItems] = useState(() => getCachedData(HOME_NEW_ARRIVALS_CACHE_KEY) || []);
  const [loading, setLoading] = useState(() => !getCachedData(HOME_NEW_ARRIVALS_CACHE_KEY));

  useEffect(() => {
    let active = true;
    const cached = getCachedData(HOME_NEW_ARRIVALS_CACHE_KEY);
    if (cached) {
      setItems(cached);
      setLoading(false);
      return () => {
        active = false;
      };
    }

    cachedApiRequest('/products?newArrival=true&limit=4')
      .then(async (data) => {
        if (!active) return;
        if (data?.products?.length > 0) {
          const list = data.products.slice(0, 4);
          setCachedData(HOME_NEW_ARRIVALS_CACHE_KEY, list);
          setItems(list);
          return;
        }
        const latest = await cachedApiRequest('/products?limit=4');
        if (active) {
          const list = (latest?.products || []).slice(0, 4);
          setCachedData(HOME_NEW_ARRIVALS_CACHE_KEY, list);
          setItems(list);
        }
      })
      .catch(() => {
        if (active) setItems([]);
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, []);

  return (
    <section className="py-16 sm:py-20 lg:py-24 bg-[#E9DFD1]/65 border-y border-[#C5B6A5]/45">
      <div className="max-w-[1440px] mx-auto px-3 sm:px-6 lg:px-10">
        {/* Centered Editorial Header */}
        <div className="text-center max-w-2xl mx-auto mb-10 sm:mb-12">
          <div className="inline-flex items-center justify-center gap-3.5 sm:gap-5 mb-2.5">
            <span className="w-8 sm:w-11 h-px bg-[#B89A68]" />
            <p className="text-[10.5px] sm:text-[11px] uppercase tracking-[0.26em] font-semibold text-[#651728]">
              New Arrivals
            </p>
            <span className="w-8 sm:w-11 h-px bg-[#B89A68]" />
          </div>

          <h2 className="font-serif text-[36px] sm:text-[44px] lg:text-[48px] text-[#292622] font-normal leading-[1.1] tracking-[-0.01em]">
            Latest <em className="italic text-[#651728] font-normal">Arrivals</em>
          </h2>

          <p className="mt-2.5 text-[13.5px] sm:text-[15px] text-[#292622]/72 font-normal">
            Fresh fabrics, timeless textures, and modern favourites.
          </p>
        </div>

        {/* Unified 4-Column Product Grid */}
        {!loading && items.length === 0 ? (
          <div className="text-center py-10 text-sm text-[#292622]/65">
            No products published yet. Add products from the Admin console to display them here.
          </div>
        ) : (
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-3.5 sm:gap-5 lg:gap-6">
          {loading && items.length === 0
            ? Array.from({ length: 4 }).map((_, i) => <ProductCardSkeleton key={i} />)
            : items.map((product, idx) => (
                <motion.div
                  key={product._id || product.id}
                  initial={{ opacity: 0, y: 24 }}
                  whileInView={{ opacity: 1, y: 0 }}
                  viewport={{ once: true, amount: 0.12 }}
                  transition={{
                    duration: 0.45,
                    delay: (idx % 4) * 0.07,
                    ease: [0.22, 1, 0.36, 1],
                  }}
                >
                  <ProductCard product={product} />
                </motion.div>
              ))}
        </div>
        )}

        {/* Centered Rich Burgundy CTA */}
        <div className="mt-10 sm:mt-12 flex justify-center">
          <Link
            to="/collections/all"
            className="inline-flex items-center justify-center gap-2.5 rounded-full bg-[#651728] hover:bg-[#48101D] text-[#FCFAF7] text-xs sm:text-[13px] uppercase tracking-[0.16em] font-medium px-8 py-3.5 shadow-[0_8px_22px_rgba(101,23,40,0.22)] transition-all duration-200 active:scale-[0.98]"
          >
            <span>View All New Arrivals</span>
            <ArrowRight className="w-4 h-4 stroke-[1.75]" />
          </Link>
        </div>
      </div>
    </section>
  );
}
