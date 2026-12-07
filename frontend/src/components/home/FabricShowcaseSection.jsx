import { Component, Suspense, lazy, useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { motion, useReducedMotion } from 'framer-motion';
import { ArrowRight, RotateCcw, MoveHorizontal } from 'lucide-react';
import { defaultFabricShowcase } from '../../data/fabricShowcaseDefaults';
import { apiRequest } from '../../services/api';

const MannequinCanvas = lazy(() => import('./MannequinCanvas'));

class WebGLErrorBoundary extends Component {
  constructor(props) {
    super(props);
    this.state = { hasError: false };
  }
  static getDerivedStateFromError() {
    return { hasError: true };
  }
  render() {
    if (this.state.hasError) return this.props.fallback;
    return this.props.children;
  }
}

function supportsWebGL() {
  try {
    const canvas = document.createElement('canvas');
    return Boolean(
      window.WebGLRenderingContext &&
        (canvas.getContext('webgl') || canvas.getContext('experimental-webgl'))
    );
  } catch {
    return false;
  }
}

export default function FabricShowcaseSection() {
  const prefersReducedMotion = useReducedMotion();
  const sectionRef = useRef(null);
  const controlsRef = useRef(null);

  const [showcase, setShowcase] = useState(defaultFabricShowcase);
  const [selectedVariantSlug, setSelectedVariantSlug] = useState(defaultFabricShowcase.defaultVariant);
  const [selectedColor, setSelectedColor] = useState(
    defaultFabricShowcase.variants[0].colors[0]
  );
  const [shouldLoad3D, setShouldLoad3D] = useState(false);
  const [isInView, setIsInView] = useState(false);
  const [webglAvailable] = useState(() => (typeof window !== 'undefined' ? supportsWebGL() : false));

  // Hydrate dynamic FabricShowcase from backend if available
  useEffect(() => {
    apiRequest('/fabric-showcase')
      .then((data) => {
        if (data && data.showcase) {
          setShowcase(data.showcase);
          const defVar =
            data.showcase.variants?.find((v) => v.slug === data.showcase.defaultVariant) ||
            data.showcase.variants?.[0];
          if (defVar) {
            setSelectedVariantSlug(defVar.slug);
            const defCol =
              defVar.colors?.find((c) => c.name === data.showcase.defaultColor) ||
              defVar.colors?.[0];
            if (defCol) setSelectedColor(defCol);
          }
        }
      })
      .catch(() => {});
  }, []);

  // Lazy-load 3D Canvas when approaching viewport & pause rendering when outside viewport
  useEffect(() => {
    const el = sectionRef.current;
    if (!el) return;
    const observer = new IntersectionObserver(
      ([entry]) => {
        setIsInView(entry.isIntersecting);
        if (entry.isIntersecting) setShouldLoad3D(true);
      },
      { rootMargin: '220px 0px' }
    );
    observer.observe(el);
    return () => observer.disconnect();
  }, []);

  if (!showcase || showcase.isActive === false) return null;

  const variants = (showcase.variants || []).filter((v) => v.isActive !== false);
  const activeVariant = variants.find((v) => v.slug === selectedVariantSlug) || variants[0];
  const activeColors = activeVariant?.colors || [];
  const activeColor =
    activeColors.find((c) => c.name === selectedColor?.name) || activeColors[0] || {
      name: 'Warm Ivory',
      hex: '#F4EFE6',
    };

  const handleVariantChange = (variant) => {
    setSelectedVariantSlug(variant.slug);
    if (variant.colors?.length > 0) {
      setSelectedColor(variant.colors[0]);
    }
  };

  const handleResetRotation = () => {
    if (controlsRef.current) {
      controlsRef.current.reset();
    }
  };

  const activeModelUrl = activeVariant?.modelUrl || showcase.modelUrl || '';
  const ctaDestination = activeVariant?.linkedProductId?.slug
    ? `/products/${activeVariant.linkedProductId.slug}`
    : showcase.ctaUrl || '/collections/fabrics';

  const StaticFallback = (
    <div className="relative w-full h-full flex items-center justify-center">
      <img
        src={activeVariant?.previewImage || showcase.fallbackImage || '/images/brand-story.jpg'}
        alt={activeVariant?.name || showcase.title}
        className="w-full h-full object-cover"
      />
    </div>
  );

  return (
    <section
      ref={sectionRef}
      aria-label="Interactive 3D Fabric Showcase"
      className="py-16 sm:py-20 lg:py-24 border-b border-[#282521]/8 overflow-hidden"
      style={{ backgroundColor: showcase.desktopBackground || '#F8F5EF' }}
    >
      <div className="max-w-[1440px] mx-auto px-4 sm:px-6 lg:px-10">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-16 items-center">
          {/* Left Column: 3D Mannequin Showroom Stage */}
          <motion.div
            initial={prefersReducedMotion ? false : { opacity: 0, y: 18 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true, amount: 0.2 }}
            transition={{ duration: 0.7 }}
            className="lg:col-span-6 relative"
          >
            <div className="relative w-full h-[420px] sm:h-[520px] lg:h-[600px] bg-gradient-to-b from-[#E4D7C5]/25 via-[#F8F5EF]/60 to-[#E4D7C5]/35 border border-[#282521]/8">
              {webglAvailable && shouldLoad3D ? (
                <WebGLErrorBoundary fallback={StaticFallback}>
                  <Suspense
                    fallback={
                      <div className="w-full h-full flex items-center justify-center text-xs uppercase tracking-[0.2em] text-[#282521]/50">
                        Preparing Atelier 3D View...
                      </div>
                    }
                  >
                    <MannequinCanvas
                      modelUrl={activeModelUrl}
                      colorHex={activeColor.hex}
                      fabricType={activeVariant?.fabricType || 'silk'}
                      autoRotate={showcase.autoRotate}
                      rotationSpeed={showcase.rotationSpeed || 0.45}
                      isInView={isInView}
                      controlsRef={controlsRef}
                      prefersReducedMotion={prefersReducedMotion}
                    />
                  </Suspense>
                </WebGLErrorBoundary>
              ) : (
                StaticFallback
              )}

              {/* Subtle 360° Rotation Indicator & Reset Control */}
              <div className="absolute bottom-4 left-4 right-4 flex items-center justify-between pointer-events-none">
                <span className="inline-flex items-center gap-2 px-3 py-1.5 bg-[#F8F5EF]/88 backdrop-blur-sm border border-[#282521]/10 text-[10px] uppercase tracking-[0.18em] text-[#282521]/75">
                  <MoveHorizontal className="w-3.5 h-3.5 text-[#AD9065] stroke-[1.5]" />
                  Drag to Rotate 360°
                </span>

                {webglAvailable && (
                  <button
                    type="button"
                    onClick={handleResetRotation}
                    aria-label="Reset mannequin rotation"
                    className="pointer-events-auto p-2 bg-[#F8F5EF]/88 backdrop-blur-sm border border-[#282521]/10 text-[#282521]/70 hover:text-[#AD9065] transition-colors"
                    title="Reset view"
                  >
                    <RotateCcw className="w-3.5 h-3.5 stroke-[1.5]" />
                  </button>
                )}
              </div>
            </div>
          </motion.div>

          {/* Right Column: Editorial Copy, Fabric Variants & Color Swatches */}
          <motion.div
            initial={prefersReducedMotion ? false : { opacity: 0, y: 18 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true, amount: 0.2 }}
            transition={{ duration: 0.7, delay: 0.1 }}
            className="lg:col-span-6 max-w-xl space-y-6"
          >
            <div className="space-y-3">
              <p className="text-[11px] uppercase tracking-[0.24em] text-[#AD9065] font-medium">
                {showcase.eyebrow}
              </p>
              <h2 className="font-serif text-3xl sm:text-4xl lg:text-[46px] leading-[1.1] text-[#282521] font-normal">
                {showcase.title}
              </h2>
              <p className="text-sm sm:text-[15px] leading-relaxed text-[#282521]/78">
                {activeVariant?.description || showcase.description}
              </p>
            </div>

            {/* Fabric Variant Selector */}
            <div className="space-y-3 pt-1">
              <p className="text-[11px] uppercase tracking-[0.18em] text-[#282521]/60">
                Select Material — <span className="text-[#282521]">{activeVariant?.name}</span>
              </p>
              <div className="flex flex-wrap gap-2">
                {variants.map((variant) => {
                  const isSelected = variant.slug === activeVariant?.slug;
                  return (
                    <button
                      key={variant._id || variant.slug}
                      type="button"
                      onClick={() => handleVariantChange(variant)}
                      className={`px-4 py-2 text-xs uppercase tracking-[0.14em] border transition-colors ${
                        isSelected
                          ? 'bg-[#282521] text-[#F8F5EF] border-[#282521]'
                          : 'bg-transparent text-[#282521]/80 border-[#282521]/20 hover:border-[#AD9065]'
                      }`}
                    >
                      {variant.name}
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Color Swatches */}
            {activeColors.length > 0 && (
              <div className="space-y-3 pt-1">
                <p className="text-[11px] uppercase tracking-[0.18em] text-[#282521]/60">
                  Shade — <span className="text-[#282521]">{activeColor.name}</span>
                </p>
                <div className="flex flex-wrap items-center gap-3">
                  {activeColors.map((color) => {
                    const isActiveColor = color.name === activeColor.name;
                    return (
                      <button
                        key={color.name}
                        type="button"
                        onClick={() => setSelectedColor(color)}
                        aria-label={`Select color ${color.name}`}
                        title={color.name}
                        className={`w-7 h-7 rounded-full border transition-all ${
                          isActiveColor
                            ? 'border-[#282521] scale-110 ring-1 ring-[#AD9065] ring-offset-2 ring-offset-[#F8F5EF]'
                            : 'border-[#282521]/25 hover:scale-105'
                        }`}
                        style={{ backgroundColor: color.hex }}
                      />
                    );
                  })}
                </div>
              </div>
            )}

            {/* Explore Fabrics CTA */}
            <div className="pt-3">
              <Link
                to={ctaDestination}
                className="inline-flex items-center gap-3 px-7 py-3.5 bg-[#282521] text-[#F8F5EF] text-xs uppercase tracking-[0.2em] hover:bg-[#AD9065] transition-colors"
              >
                {showcase.ctaLabel || 'Explore Fabrics'}
                <ArrowRight className="w-4 h-4 stroke-[1.5]" />
              </Link>
            </div>
          </motion.div>
        </div>
      </div>
    </section>
  );
}
