import { useState, useEffect, useRef, useMemo } from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight, ChevronLeft, ChevronRight, ShoppingBag, HandHeart } from 'lucide-react';
import { AnimatePresence, motion } from 'framer-motion';
import { siteConfig } from '../../data/siteConfig';
import { useStore } from '../../context/StoreContext';

function AnimatedNumber({ value }) {
  const target = Number(value) || 0;
  const [displayValue, setDisplayValue] = useState(target);
  const currentRef = useRef(target);

  useEffect(() => {
    const start = currentRef.current;
    if (start === target) return;

    const duration = 650;
    const startTime = performance.now();
    let frameId = null;

    const tick = (now) => {
      const elapsed = now - startTime;
      const progress = Math.min(1, elapsed / duration);
      const eased = 1 - Math.pow(1 - progress, 3);
      const next = Math.round(start + (target - start) * eased);
      currentRef.current = next;
      setDisplayValue(next);
      if (progress < 1) {
        frameId = requestAnimationFrame(tick);
      }
    };

    frameId = requestAnimationFrame(tick);
    return () => {
      if (frameId !== null) cancelAnimationFrame(frameId);
    };
  }, [target]);

  return <>{displayValue.toLocaleString('en-IN')}</>;
}

export default function HeroSection() {
  const { liveHomepage, charityStats } = useStore();
  const slides = useMemo(() => {
    const fallbackSlides = siteConfig.heroSlides.slice(0, 3);
    const activeBanners = (liveHomepage?.banners || []).filter((b) => b?.isActive !== false);

    if (activeBanners.length > 0) {
      return activeBanners.map((b, idx) => {
        const isCharity =
          /their smile|charity/i.test(b.heading || '') ||
          /charity/i.test(b.eyebrow || '') ||
          (idx === 2 && activeBanners.length === 3 && /foundations of fine tailoring/i.test(b.heading || ''));

        return {
          id: b._id || b.title || `banner-${idx}`,
          eyebrow: b.eyebrow || '',
          heading: b.heading || b.title || '',
          highlightedHeading: b.highlightedHeading || '',
          subheading: b.subheading || '',
          description: b.description || '',
          ctaLabel: b.ctaLabel || 'Explore Collections',
          ctaLink: b.ctaLink || '/collections/all',
          secondaryCtaLabel: b.secondaryCtaLabel || '',
          secondaryCtaLink: b.secondaryCtaLink || '',
          image: b.desktopImage?.url || '/images/hero-silk.jpg',
          mobileImage: b.mobileImage?.url || b.desktopImage?.url || '/images/hero-silk.jpg',
          desktopPosition: b.desktopPosition || 'object-center',
          mobilePosition: b.mobilePosition || 'object-center',
          overlayOpacity: b.overlayOpacity ?? 85,
          contentAlignment: b.contentAlignment || 'left',
          isCharitySlide: isCharity,
          alt: b.heading || b.title || 'Featured collection banner',
        };
      });
    }

    return fallbackSlides.map((s, idx) =>
      idx === 2
        ? {
          ...s,
          isCharitySlide: true,
          overlayOpacity: 85,
          contentAlignment: 'left',
          alt: s.alt || 'U & A Creations By Angel Rose — Your Order, Their Smile Charity Initiative',
        }
        : { ...s, overlayOpacity: 85, contentAlignment: 'left' }
    );
  }, [liveHomepage]);
  const [current, setCurrent] = useState(0);
  const touchStartX = useRef(null);

  useEffect(() => {
    setCurrent((prev) => (slides.length > 0 ? prev % slides.length : 0));
  }, [slides.length]);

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

  const slide = slides[current % slides.length] || slides[0];
  const scrimAlpha = Math.max(0, Math.min(1, (Number(slide.overlayOpacity ?? 85) || 0) / 100));
  const alignClass =
    slide.contentAlignment === 'center'
      ? 'mx-auto text-center items-center'
      : slide.contentAlignment === 'right'
        ? 'ml-auto text-right items-end'
        : 'mr-auto text-left items-start';

  return (
    <section
      aria-label="Featured Textile Collections"
      onTouchStart={handleTouchStart}
      onTouchEnd={handleTouchEnd}
      style={{ colorScheme: 'light', forcedColorAdjust: 'none' }}
      className="relative w-full h-[78svh] min-h-[540px] max-h-[700px] md:h-[76vh] md:min-h-[520px] md:max-h-[860px] overflow-hidden bg-[#E4D7C5]"
    >
      {/* Crossfade Slide Images */}
      <AnimatePresence initial={false}>
        <motion.div
          key={slide.id}
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.75, ease: [0.22, 1, 0.36, 1] }}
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
          <div
            className="absolute inset-0"
            style={{
              background:
                slide.contentAlignment === 'right'
                  ? `linear-gradient(to left, rgba(252,250,247,${scrimAlpha}), rgba(252,250,247,${(
                    scrimAlpha * 0.7
                  ).toFixed(2)}), transparent)`
                  : slide.contentAlignment === 'center'
                    ? `rgba(252,250,247,${(scrimAlpha * 0.68).toFixed(2)})`
                    : `linear-gradient(to right, rgba(252,250,247,${scrimAlpha}), rgba(252,250,247,${(
                      scrimAlpha * 0.7
                    ).toFixed(2)}), transparent)`,
            }}
          />
        </motion.div>
      </AnimatePresence>

      {/* Editorial Text Overlay (Black Lettering) */}
      <div className="relative z-10 h-full max-w-[1440px] mx-auto px-5 sm:px-8 lg:px-12 flex flex-col justify-end pb-14 sm:pb-16 md:justify-center md:pb-0">
        <AnimatePresence mode="wait" initial={false}>
          <motion.div
            key={slide.id}
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -6 }}
            transition={{ duration: 0.45, ease: [0.22, 1, 0.36, 1] }}
            className={`max-w-xl text-[#111111] flex flex-col ${alignClass}`}
          >
            {slide.isCharitySlide ? (
              <>
                <p className="text-[11px] sm:text-xs uppercase tracking-[0.26em] text-[#8A6D43] mb-2.5 sm:mb-3 font-semibold">
                  CHARITY INITIATIVE
                </p>
                <h1 className="font-serif text-[28px] sm:text-5xl lg:text-[54px] leading-[1.1] tracking-[0.02em] font-normal text-[#111111] mb-2 md:mb-2.5">
                  YOUR ORDER, THEIR SMILE <span aria-hidden="true">❤️</span>
                </h1>
                <p className="font-serif italic text-base sm:text-2xl text-[#651728] mb-2 md:mb-2.5">
                  ₹10 from Every Order
                </p>
                <p className="text-xs sm:text-sm leading-relaxed text-[#111111]/80 max-w-md mb-4 md:mb-5">
                  A small contribution from us, made in your name, to make someone&apos;s life a little better.
                </p>

                {/* Dynamic Charity Statistics */}
                <div className="inline-flex items-center gap-6 sm:gap-10 px-6 sm:px-9 py-4 sm:py-5 mb-5 md:mb-6 bg-[#FCFAF7]/88 backdrop-blur-sm border border-[#B89A68]/50 shadow-[0_10px_28px_rgba(40,37,33,0.07)]">
                  <div className="flex items-center gap-3 sm:gap-4">
                    <ShoppingBag className="w-5 h-5 sm:w-6 sm:h-6 text-[#B89A68] stroke-[1.6] shrink-0" />
                    <div>
                      <p className="font-serif text-2xl sm:text-4xl leading-none text-[#651728] font-medium tabular-nums">
                        <AnimatedNumber value={charityStats?.totalOrders || 0} />
                      </p>
                      <p className="text-[11px] sm:text-xs uppercase tracking-[0.16em] text-[#111111]/70 mt-1.5">
                        Eligible Orders
                      </p>
                    </div>
                  </div>

                  <div className="w-px h-11 sm:h-14 bg-[#B89A68]/45 shrink-0" aria-hidden="true" />

                  <div className="flex items-center gap-3 sm:gap-4">
                    <HandHeart className="w-5 h-5 sm:w-6 sm:h-6 text-[#B89A68] stroke-[1.6] shrink-0" />
                    <div>
                      <p className="font-serif text-2xl sm:text-4xl leading-none text-[#651728] font-medium tabular-nums">
                        ₹<AnimatedNumber value={charityStats?.totalCharityAmount || 0} />
                      </p>
                      <p className="text-[11px] sm:text-xs uppercase tracking-[0.16em] text-[#111111]/70 mt-1.5">
                        Charity Fund
                      </p>
                    </div>
                  </div>
                </div>

                {Number(charityStats?.lastCollectedAmount) > 0 && (
                  <p className="text-[11px] sm:text-xs uppercase tracking-[0.16em] text-[#651728] font-medium mb-3">
                    Last Time Collected: ₹{Number(charityStats.lastCollectedAmount).toLocaleString('en-IN')}
                  </p>
                )}

                <div className="space-y-0.5">
                  <p className="text-[11px] sm:text-xs uppercase tracking-[0.2em] font-semibold text-[#8A6D43]">
                    U &amp; A Creations By Angel Rose
                  </p>
                  <p className="font-serif italic text-xs sm:text-sm text-[#111111]/75">
                    Shopping with a purpose. Sharing with love.
                  </p>
                </div>
              </>
            ) : (
              <>
                <p className="text-[11px] sm:text-xs uppercase tracking-[0.26em] text-[#111111]/75 mb-3 font-semibold">
                  {slide.eyebrow}
                </p>
                <h1 className="font-serif text-[28px] sm:text-5xl lg:text-[56px] leading-[1.1] tracking-[0.02em] font-normal text-[#111111] mb-2.5 md:mb-3">
                  {slide.heading}{' '}
                  {slide.highlightedHeading && (
                    <span className="italic text-[#651728]">{slide.highlightedHeading}</span>
                  )}
                </h1>
                {slide.subheading && (
                  <p className="font-serif italic text-base sm:text-2xl text-[#111111]/85 mb-2.5 md:mb-3">
                    {slide.subheading}
                  </p>
                )}
                {slide.description && (
                  <p className="text-xs sm:text-sm leading-relaxed text-[#111111]/80 max-w-md mb-5 md:mb-7">
                    {slide.description}
                  </p>
                )}
                <div className="flex flex-wrap items-center gap-3">
                  <Link
                    to={slide.ctaLink}
                    className="inline-flex items-center gap-3 px-6 py-3 min-h-[44px] md:px-7 md:py-3.5 bg-[#111111] text-[#FCFAF7] text-xs uppercase tracking-[0.2em] font-semibold hover:bg-[#651728] active:scale-[0.98] transition-all shadow-[0_8px_24px_rgba(17,17,17,0.18)]"
                  >
                    {slide.ctaLabel}
                    <ArrowRight className="w-4 h-4 stroke-[1.5]" />
                  </Link>
                  {slide.secondaryCtaLabel && slide.secondaryCtaLink && (
                    <Link
                      to={slide.secondaryCtaLink}
                      className="inline-flex items-center gap-2 px-6 py-3 min-h-[44px] md:px-7 md:py-3.5 border border-[#111111]/45 text-[#111111] text-xs uppercase tracking-[0.2em] font-semibold hover:bg-[#111111] hover:text-[#FCFAF7] active:scale-[0.98] transition-all"
                    >
                      {slide.secondaryCtaLabel}
                    </Link>
                  )}
                </div>
              </>
            )}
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
                className={`block h-[2px] transition-all duration-300 ${current === idx ? 'w-10 bg-[#111111]' : 'w-5 bg-[#111111]/35 hover:bg-[#111111]/70'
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
