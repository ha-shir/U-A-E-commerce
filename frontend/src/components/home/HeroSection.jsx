import { useState, useEffect, useRef, useMemo } from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight, ChevronLeft, ChevronRight } from 'lucide-react';
import { AnimatePresence, motion } from 'framer-motion';
import { siteConfig } from '../../data/siteConfig';
import { useStore } from '../../context/StoreContext';

export default function HeroSection() {
  const { liveHomepage } = useStore();
  const slides = useMemo(() => {
    const activeBanners = (liveHomepage?.banners || []).filter((b) => b?.isActive !== false);
    if (activeBanners.length > 0) {
      return activeBanners.map((b) => ({
        id: b._id || b.title,
        eyebrow: b.eyebrow || '',
        heading: b.heading || b.title || '',
        subheading: b.subheading || '',
        description: b.description || '',
        ctaLabel: b.ctaLabel || 'Explore Collections',
        ctaLink: b.ctaLink || '/collections/all',
        image: b.desktopImage?.url || '/images/hero-silk.jpg',
        mobileImage: b.mobileImage?.url || b.desktopImage?.url || '/images/hero-silk.jpg',
        desktopPosition: b.desktopPosition || 'object-center',
        mobilePosition: b.mobilePosition || 'object-center',
        alt: b.heading || b.title || 'Featured collection banner',
      }));
    }
    return siteConfig.heroSlides;
  }, [liveHomepage]);
  const [current, setCurrent] = useState(0);
  const touchStartX = useRef(null);

  useEffect(() => {
    const timer = setInterval(() => {
      setCurrent((prev) => (prev + 1) % slides.length);
    }, 6500);
    return () => clearInterval(timer);
  }, [slides.length]);

  const prevSlide = () => setCurrent((c) => (c - 1 + slides.length) % slides.length);
  const nextSlide = () => setCurrent((c) => (c + 1) % slides.length);

  const handleTouchStart = (e) => {
    touchStartX.current = e.touches[0].clientX;
  };

  const handleTouchEnd = (e) => {
    if (touchStartX.current === null) return;
    const diff = touchStartX.current - e.changedTouches[0].clientX;
    if (Math.abs(diff) > 45) {
      if (diff > 0) nextSlide();
      else prevSlide();
    }
    touchStartX.current = null;
  };

  const slide = slides[current];

  return (
    <section
      aria-label="Featured Textile Collections"
      onTouchStart={handleTouchStart}
      onTouchEnd={handleTouchEnd}
      style={{ colorScheme: 'light', forcedColorAdjust: 'none' }}
      className="relative w-full h-[78svh] min-h-[540px] max-h-[700px] md:h-[76vh] md:min-h-[520px] md:max-h-[860px] overflow-hidden bg-[#E4D7C5]"
    >
      {/* Crossfade Slide Images */}
      <AnimatePresence mode="wait">
        <motion.div
          key={slide.id}
          initial={{ opacity: 0, scale: 1.02 }}
          animate={{ opacity: 1, scale: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.9, ease: [0.22, 1, 0.36, 1] }}
          className="absolute inset-0"
        >
          <picture>
            <source media="(max-width: 767px)" srcSet={slide.mobileImage || slide.image} />
            <img
              src={slide.image}
              alt={slide.alt}
              fetchPriority="high"
              className="w-full h-full object-cover object-center"
            />
          </picture>
          {/* Soft warm-ivory editorial scrim for crisp black lettering legibility */}
          <div className="absolute inset-0 bg-gradient-to-t from-[#FCFAF7]/95 via-[#FCFAF7]/78 to-[#FCFAF7]/15 md:bg-gradient-to-r md:from-[#FCFAF7]/94 md:via-[#FCFAF7]/68 md:to-transparent" />
        </motion.div>
      </AnimatePresence>

      {/* Editorial Text Overlay (Black Lettering) */}
      <div className="relative z-10 h-full max-w-[1440px] mx-auto px-5 sm:px-8 lg:px-12 flex flex-col justify-end pb-14 sm:pb-16 md:justify-center md:pb-0">
        <AnimatePresence mode="wait">
          <motion.div
            key={slide.id}
            initial={{ opacity: 0, y: 14 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -8 }}
            transition={{ duration: 0.65, ease: [0.22, 1, 0.36, 1] }}
            className="max-w-xl text-[#111111]"
          >
            <p className="text-[11px] sm:text-xs uppercase tracking-[0.26em] text-[#111111]/75 mb-3 font-semibold">
              {slide.eyebrow}
            </p>
            <h1 className="font-serif text-[28px] sm:text-5xl lg:text-[56px] leading-[1.1] tracking-[0.02em] font-normal text-[#111111] mb-2.5 md:mb-3">
              {slide.heading}
            </h1>
            <p className="font-serif italic text-base sm:text-2xl text-[#111111]/85 mb-2.5 md:mb-3">
              {slide.subheading}
            </p>
            <p className="text-xs sm:text-sm leading-relaxed text-[#111111]/80 max-w-md mb-5 md:mb-7">
              {slide.description}
            </p>
            <Link
              to={slide.ctaLink}
              className="inline-flex items-center gap-3 px-6 py-3 min-h-[44px] md:px-7 md:py-3.5 bg-[#111111] text-[#FCFAF7] text-xs uppercase tracking-[0.2em] font-semibold hover:bg-[#651728] active:scale-[0.98] transition-all shadow-[0_8px_24px_rgba(17,17,17,0.18)]"
            >
              {slide.ctaLabel}
              <ArrowRight className="w-4 h-4 stroke-[1.5]" />
            </Link>
          </motion.div>
        </AnimatePresence>
      </div>

      {/* Minimal Carousel Controls */}
      <div className="absolute bottom-6 left-5 right-5 sm:left-8 sm:right-8 lg:left-12 lg:right-12 z-20 max-w-[1440px] mx-auto flex items-center justify-between">
        <div className="flex items-center gap-2">
          {slides.map((s, idx) => (
            <button
              key={s.id}
              type="button"
              onClick={() => setCurrent(idx)}
              aria-label={`Go to slide ${idx + 1}`}
              className="py-3 -my-3 px-0.5 flex items-center"
            >
              <span
                className={`block h-[2px] transition-all duration-300 ${
                  current === idx ? 'w-10 bg-[#111111]' : 'w-5 bg-[#111111]/35 hover:bg-[#111111]/70'
                }`}
              />
            </button>
          ))}
        </div>

        <div className="hidden sm:flex items-center gap-2">
          <button
            type="button"
            onClick={prevSlide}
            aria-label="Previous slide"
            className="p-2 border border-[#111111]/35 text-[#111111] hover:bg-[#111111] hover:text-[#FCFAF7] transition-colors"
          >
            <ChevronLeft className="w-4 h-4 stroke-[1.5]" />
          </button>
          <button
            type="button"
            onClick={nextSlide}
            aria-label="Next slide"
            className="p-2 border border-[#111111]/35 text-[#111111] hover:bg-[#111111] hover:text-[#FCFAF7] transition-colors"
          >
            <ChevronRight className="w-4 h-4 stroke-[1.5]" />
          </button>
        </div>
      </div>
    </section>
  );
}
