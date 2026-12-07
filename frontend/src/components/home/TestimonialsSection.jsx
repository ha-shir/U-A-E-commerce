import { useState, useEffect, useRef, useMemo } from 'react';
import { motion } from 'framer-motion';
import { Star, Quote, ChevronLeft, ChevronRight } from 'lucide-react';
import { useStore } from '../../context/StoreContext';

const DEFAULT_TESTIMONIALS = [
  {
    id: 'meera',
    quote:
      'The silk charmeuse and matching chantilly laces arrived with exact meterage and zero shade variation. It has become our go-to sourcing studio for bridal trousseaus.',
    author: 'Meera Nair',
    role: 'Bridal Couturier · Kochi',
    rating: 5,
  },
  {
    id: 'ananya',
    quote:
      'Their WhatsApp consultation saved us days of swatch hunting. Being able to pair dyeable organza with the right satin lining in one order makes studio production effortless.',
    author: 'Ananya Menon',
    role: 'Founder, Studio Varnam · Bengaluru',
    rating: 5,
  },
  {
    id: 'roshni',
    quote:
      'Even delicate embroidered trims and freshwater pearl buttons are packed with remarkable care. Consistent quality across both small custom cuts and boutique bulk orders.',
    author: 'Roshni Varghese',
    role: 'Bespoke Tailoring Atelier · Thrissur',
    rating: 5,
  },
];

export default function TestimonialsSection() {
  const { liveHomepage } = useStore();
  const testimonials = useMemo(() => {
    const live = (liveHomepage?.testimonials || []).filter((t) => t?.isActive !== false);
    if (live.length > 0) {
      return live.map((t, idx) => ({
        id: t._id || `testimonial-${idx}`,
        quote: t.quote,
        author: t.author,
        role: t.role || '',
        rating: t.rating || 5,
      }));
    }
    return DEFAULT_TESTIMONIALS;
  }, [liveHomepage]);

  const [activeIdx, setActiveIdx] = useState(0);
  const [isPaused, setIsPaused] = useState(false);
  const touchStartX = useRef(null);

  const total = testimonials.length;
  const nextCard = () => setActiveIdx((prev) => (prev + 1) % total);
  const prevCard = () => setActiveIdx((prev) => (prev - 1 + total) % total);

  useEffect(() => {
    if (activeIdx >= total) setActiveIdx(0);
  }, [activeIdx, total]);

  useEffect(() => {
    if (isPaused) return;
    const timer = setInterval(() => {
      setActiveIdx((prev) => (prev + 1) % total);
    }, 5000);
    return () => clearInterval(timer);
  }, [isPaused, total]);

  const handleTouchStart = (e) => {
    setIsPaused(true);
    touchStartX.current = e.touches[0].clientX;
  };

  const handleTouchEnd = (e) => {
    if (touchStartX.current !== null) {
      const diff = touchStartX.current - e.changedTouches[0].clientX;
      if (Math.abs(diff) > 40) {
        if (diff > 0) nextCard();
        else prevCard();
      }
      touchStartX.current = null;
    }
    setTimeout(() => setIsPaused(false), 3000);
  };

  return (
    <section className="py-16 sm:py-20 lg:py-24 bg-[#E9DFD1]/45 border-b border-[#E9DFD1] overflow-hidden">
      <div className="max-w-[1440px] mx-auto px-4 sm:px-6 lg:px-10">
        {/* Centered Editorial Header */}
        <div className="text-center max-w-2xl mx-auto mb-10 sm:mb-12">
          <div className="inline-flex items-center justify-center gap-3.5 sm:gap-5 mb-2.5">
            <span className="w-8 sm:w-11 h-px bg-[#B89A68]" />
            <p className="text-[10.5px] sm:text-[11px] uppercase tracking-[0.26em] font-semibold text-[#651728]">
              Designer &amp; Boutique Testimonials
            </p>
            <span className="w-8 sm:w-11 h-px bg-[#B89A68]" />
          </div>

          <h2 className="font-serif text-[32px] sm:text-[42px] lg:text-[46px] text-[#292622] font-normal leading-[1.12] tracking-[-0.01em]">
            Trusted by <em className="italic text-[#651728] font-normal">Studios &amp; Creators</em>
          </h2>

          <p className="mt-2.5 text-[13.5px] sm:text-[15px] text-[#292622]/72 font-normal">
            Words from fashion houses, boutique owners, and tailors who craft with our textiles.
          </p>
        </div>

        {/* 3D Layered Card Stack */}
        <div
          className="max-w-xl lg:max-w-2xl mx-auto"
          onMouseEnter={() => setIsPaused(true)}
          onMouseLeave={() => setIsPaused(false)}
          onTouchStart={handleTouchStart}
          onTouchEnd={handleTouchEnd}
        >
          <div
            className="relative h-[320px] sm:h-[300px] w-full"
            style={{ perspective: 1200 }}
          >
            {testimonials.map((item, idx) => {
              // Position in stack: 0 = front, 1 = behind, 2 = back
              const offset = (idx - activeIdx + total) % total;
              const isFront = offset === 0;
              const rating = item.rating || 5;

              return (
                <motion.article
                  key={item.id}
                  onClick={() => {
                    if (!isFront) setActiveIdx(idx);
                    else nextCard();
                  }}
                  initial={false}
                  animate={{
                    y: offset * 20,
                    scale: 1 - offset * 0.055,
                    rotateX: offset * -3.5,
                    opacity: offset === 0 ? 1 : offset === 1 ? 0.88 : 0.72,
                    zIndex: total - offset,
                  }}
                  transition={{
                    type: 'spring',
                    stiffness: 240,
                    damping: 26,
                    mass: 0.9,
                  }}
                  style={{
                    transformOrigin: 'top center',
                    transformStyle: 'preserve-3d',
                  }}
                  className={`absolute inset-x-0 top-0 min-h-[250px] sm:min-h-[245px] flex flex-col justify-between rounded-[18px] p-6 sm:p-8 cursor-pointer select-none transition-shadow duration-300 ${
                    isFront
                      ? 'bg-[#FCFAF7] border border-[#B89A68]/55 shadow-[0_20px_44px_rgba(101,23,40,0.12)]'
                      : 'bg-[#F5EFE6] border border-[#C5B6A5]/60 shadow-[0_10px_24px_rgba(41,38,34,0.06)]'
                  }`}
                >
                  <div>
                    <div className="flex items-center justify-between mb-4 sm:mb-5">
                      <div className="flex items-center gap-1 text-[#B89A68]" aria-label={`${rating} out of 5 stars`}>
                        {Array.from({ length: rating }).map((_, starIdx) => (
                          <Star key={starIdx} className="w-3.5 h-3.5 fill-current" />
                        ))}
                      </div>
                      <Quote className="w-5 h-5 text-[#651728]/30 stroke-[1.5]" aria-hidden="true" />
                    </div>

                    <blockquote className="font-serif text-[18px] sm:text-[21px] leading-[1.45] text-[#292622] italic">
                      &ldquo;{item.quote}&rdquo;
                    </blockquote>
                  </div>

                  <footer className="mt-5 pt-4 border-t border-[#E9DFD1] flex items-center justify-between gap-4">
                    <div>
                      <p className="text-xs uppercase tracking-[0.18em] font-semibold text-[#651728]">
                        {item.author}
                      </p>
                      <p className="text-xs text-[#292622]/65 mt-0.5">{item.role}</p>
                    </div>
                    <span className="text-[10px] uppercase tracking-[0.18em] text-[#B89A68] font-medium shrink-0">
                      {String(idx + 1).padStart(2, '0')} / {String(total).padStart(2, '0')}
                    </span>
                  </footer>
                </motion.article>
              );
            })}
          </div>

          {/* 3D Stack Controls (Prev / Dots / Next) */}
          <div className="mt-6 flex items-center justify-center gap-4">
            <button
              type="button"
              onClick={prevCard}
              aria-label="Previous testimonial"
              className="w-9 h-9 rounded-full border border-[#C5B6A5]/70 bg-[#FCFAF7] flex items-center justify-center text-[#651728] hover:bg-[#651728] hover:text-[#FCFAF7] active:scale-95 transition-all"
            >
              <ChevronLeft className="w-4 h-4 stroke-[1.75]" />
            </button>

            <div className="flex items-center gap-2">
              {testimonials.map((item, idx) => (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => setActiveIdx(idx)}
                  aria-label={`Show testimonial ${idx + 1}`}
                  className={`h-2 rounded-full transition-all duration-300 ${
                    idx === activeIdx
                      ? 'w-7 bg-[#651728]'
                      : 'w-2 bg-[#C5B6A5]/80 hover:bg-[#B89A68]'
                  }`}
                />
              ))}
            </div>

            <button
              type="button"
              onClick={nextCard}
              aria-label="Next testimonial"
              className="w-9 h-9 rounded-full border border-[#C5B6A5]/70 bg-[#FCFAF7] flex items-center justify-center text-[#651728] hover:bg-[#651728] hover:text-[#FCFAF7] active:scale-95 transition-all"
            >
              <ChevronRight className="w-4 h-4 stroke-[1.75]" />
            </button>
          </div>
        </div>
      </div>
    </section>
  );
}
