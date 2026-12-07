import { Link } from 'react-router-dom';
import { motion } from 'framer-motion';
import { ArrowRight } from 'lucide-react';
import { useStore } from '../../context/StoreContext';

/**
 * Renders Signature Collections dynamically when curated in Admin -> Collections.
 */
export default function SignatureCollectionsSection() {
  const { liveHomepage } = useStore();
  const collections = (liveHomepage?.collections || []).filter((c) => c?.isActive !== false);

  if (collections.length === 0) return null;

  return (
    <section className="py-14 sm:py-18 lg:py-22 bg-[#FCFAF7]">
      <div className="max-w-[1440px] mx-auto px-4 sm:px-6 lg:px-10">
        <div className="text-center max-w-2xl mx-auto mb-9 sm:mb-11">
          <div className="inline-flex items-center justify-center gap-3.5 sm:gap-5 mb-2">
            <span className="w-8 sm:w-11 h-px bg-[#B89A68]/75" />
            <p className="text-[10.5px] sm:text-[11px] uppercase tracking-[0.26em] text-[#651728] font-semibold">
              Curated Stories
            </p>
            <span className="w-8 sm:w-11 h-px bg-[#B89A68]/75" />
          </div>

          <h2 className="font-serif text-[34px] sm:text-[44px] lg:text-[48px] text-[#111111] font-normal leading-[1.1]">
            Signature <em className="italic text-[#651728] font-normal">Collections</em>
          </h2>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4 sm:gap-6">
          {collections.map((col, idx) => (
            <motion.div
              key={col._id || col.slug || idx}
              initial={{ opacity: 0, y: 20 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true, amount: 0.15 }}
              transition={{ duration: 0.45, delay: idx * 0.08, ease: [0.22, 1, 0.36, 1] }}
            >
              <Link
                to={col.slug ? `/collections/${col.slug}` : '/collections/all'}
                className="group relative block aspect-[4/3] overflow-hidden rounded-[12px] bg-[#E9DFD1] border border-[#E5D9C8]"
              >
                <img
                  src={col.image?.url || '/images/cat-fabrics.jpg'}
                  alt={col.name || 'Signature collection'}
                  loading="lazy"
                  className="w-full h-full object-cover transition-transform duration-500 group-hover:scale-[1.04]"
                />
                <div className="absolute inset-0 bg-gradient-to-t from-[#111111]/65 via-transparent to-transparent" />
                <div className="absolute bottom-4 left-5 right-5 flex items-end justify-between text-[#FCFAF7]">
                  <div>
                    <h3 className="font-serif text-2xl font-normal">{col.name}</h3>
                    {col.description && (
                      <p className="text-xs text-[#FCFAF7]/80 line-clamp-1 mt-0.5">{col.description}</p>
                    )}
                  </div>
                  <ArrowRight className="w-4 h-4 shrink-0 transition-transform group-hover:translate-x-1" />
                </div>
              </Link>
            </motion.div>
          ))}
        </div>
      </div>
    </section>
  );
}
