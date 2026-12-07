import { useState, useEffect, useRef } from 'react';
import { useParams, Link, useNavigate } from 'react-router-dom';
import { Minus, Plus, Heart, Maximize2, MessageCircle, Check, ChevronLeft, ChevronRight, ChevronDown, X } from 'lucide-react';
import { siteConfig } from '../data/siteConfig';
import { useStore } from '../context/StoreContext';
import { cachedApiRequest, getCachedData } from '../services/api';
import ProductCard from '../components/product/ProductCard';
import ProductWatermark from '../components/product/ProductWatermark';
import { usePageMeta } from '../hooks/usePageMeta';
import { buildPaymentWhatsAppLines, getWhatsAppNumber } from '../utils/whatsappPayment';

function mapApiProduct(p) {
  const mappedImages = (p.images || [])
    .map((img) => (typeof img === 'string' ? img : img?.url))
    .filter(Boolean);
  const categorySlug = p.mainCategory?.slug || p.category;
  return {
    ...p,
    id: p._id || p.id,
    category: categorySlug,
    categoryName: p.mainCategory?.name || '',
    minOrderQty: p.minOrderQuantity ?? p.minOrderQty ?? 1,
    qtyStep: p.quantityIncrement ?? p.qtyStep ?? 1,
    isDecimalAllowed: ['meter', 'gram', 'kilogram'].includes(p.sellingUnit),
    stockQty: p.availableQuantity ?? p.stockQuantity ?? p.stockQty ?? 0,
    colors: p.colors?.length ? p.colors : p.color ? [{ name: p.color, hex: p.colorHex || '#F4EFE6' }] : [],
    images: mappedImages.length ? mappedImages : ['/images/cat-fabrics.jpg'],
  };
}

export default function ProductDetailPage() {
  const { slug } = useParams();
  const [product, setProduct] = useState(() => {
    const cached = getCachedData(`/products/${slug}`);
    return cached?.product ? mapApiProduct(cached.product) : null;
  });
  const [related, setRelated] = useState([]);
  const [loading, setLoading] = useState(() => !getCachedData(`/products/${slug}`)?.product);

  useEffect(() => {
    let active = true;
    const cached = getCachedData(`/products/${slug}`);
    if (cached?.product) {
      const mapped = mapApiProduct(cached.product);
      setProduct(mapped);
      setLoading(false);
      if (mapped.category) {
        cachedApiRequest(`/products?category=${encodeURIComponent(mapped.category)}&limit=5`)
          .then((rel) => {
            if (active && rel?.products) {
              setRelated(rel.products.filter((item) => (item._id || item.id) !== mapped.id).slice(0, 4));
            }
          })
          .catch(() => {});
      }
      return () => {
        active = false;
      };
    }

    setProduct(null);
    setRelated([]);
    setLoading(true);
    cachedApiRequest(`/products/${slug}`)
      .then((d) => {
        if (!active) return;
        if (d?.product) {
          const mapped = mapApiProduct(d.product);
          setProduct(mapped);
          if (mapped.category) {
            cachedApiRequest(`/products?category=${encodeURIComponent(mapped.category)}&limit=5`)
              .then((rel) => {
                if (active && rel?.products) {
                  setRelated(
                    rel.products.filter((item) => (item._id || item.id) !== mapped.id).slice(0, 4)
                  );
                }
              })
              .catch(() => {});
          }
        }
      })
      .catch(() => {
        if (active) setProduct(null);
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [slug]);

  const navigate = useNavigate();
  const { user, addToBag, toggleWishlist, isInWishlist, formatPrice, getUnitLabel, findLiveCategory, liveSettings } = useStore();

  const [activeImageIdx, setActiveImageIdx] = useState(0);
  const [selectedColor, setSelectedColor] = useState(null);
  const [openQuickLink, setOpenQuickLink] = useState(null);
  const [quantity, setQuantity] = useState(1);
  const [lightboxOpen, setLightboxOpen] = useState(false);
  const [addedFeedback, setAddedFeedback] = useState(false);
  const galleryTouchStartX = useRef(null);

  useEffect(() => {
    if (product) {
      setActiveImageIdx(0);
      setSelectedColor(product.colors?.[0] || null);
      setQuantity(product.minOrderQty || 1);
      setLightboxOpen(false);
    }
  }, [product]);

  useEffect(() => {
    if (!lightboxOpen) return;
    const onKeyDown = (e) => {
      if (e.key === 'Escape') setLightboxOpen(false);
      else if (e.key === 'ArrowRight' && product?.images?.length > 1) {
        setActiveImageIdx((i) => (i + 1) % product.images.length);
      } else if (e.key === 'ArrowLeft' && product?.images?.length > 1) {
        setActiveImageIdx((i) => (i - 1 + product.images.length) % product.images.length);
      }
    };
    document.body.style.overflow = 'hidden';
    window.addEventListener('keydown', onKeyDown);
    return () => {
      document.body.style.overflow = '';
      window.removeEventListener('keydown', onKeyDown);
    };
  }, [lightboxOpen, product?.images?.length]);

  usePageMeta(product?.name || 'Product Not Found', product?.description || '');

  if (loading) {
    return (
      <main className="max-w-[1440px] mx-auto px-4 sm:px-6 lg:px-10 py-16">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 animate-pulse">
          <div className="lg:col-span-7 aspect-[3/4] bg-[#E4D7C5]/40" />
          <div className="lg:col-span-5 space-y-5">
            <div className="h-4 w-28 bg-[#E4D7C5]/50" />
            <div className="h-10 w-3/4 bg-[#E4D7C5]/55" />
            <div className="h-6 w-1/3 bg-[#E4D7C5]/45" />
            <div className="h-24 w-full bg-[#E4D7C5]/35" />
          </div>
        </div>
      </main>
    );
  }

  if (!product) {
    return (
      <main className="max-w-[1440px] mx-auto px-4 py-24 text-center">
        <h1 className="font-serif text-4xl text-[#282521] mb-4">Product Not Found</h1>
        <Link
          to="/collections/fabrics"
          className="inline-block px-7 py-3.5 bg-[#282521] text-[#F8F5EF] text-xs uppercase tracking-[0.18em]"
        >
          Return to Collections
        </Link>
      </main>
    );
  }

  const categoryObj = findLiveCategory(product.category);
  const wishlisted = isInWishlist(product.id);
  const step = product.qtyStep || 1;
  const min = product.minOrderQty || 1;
  const totalPrice = product.price * quantity;

  const handleQuantityInput = (e) => {
    const val = parseFloat(e.target.value);
    if (!isNaN(val) && val >= min) {
      setQuantity(product.isDecimalAllowed ? Number(val.toFixed(2)) : Math.round(val));
    }
  };

  const waNumber = getWhatsAppNumber(liveSettings, siteConfig.whatsapp.number);
  const paymentLines = buildPaymentWhatsAppLines(liveSettings, totalPrice, siteConfig.brandName);
  const whatsappUrl = `https://wa.me/${waNumber}?text=${encodeURIComponent(
    [
      `Hello ${siteConfig.brandName}, I would like to enquire about:`,
      `${product.name} (${selectedColor?.name || 'Standard'}) — ${quantity} ${getUnitLabel(
        product.sellingUnit,
        quantity
      )} (${formatPrice(totalPrice)})`,
      ...paymentLines,
    ].join('\n')
  )}`;

  const handleAddToBag = () => {
    addToBag(product, quantity, selectedColor);
    setAddedFeedback(true);
    setTimeout(() => setAddedFeedback(false), 1600);
  };

  const handleBuyNow = () => {
    addToBag(product, quantity, selectedColor, null, { openDrawer: false });
    if (!user) {
      navigate('/login?redirect=%2Fcheckout&reason=checkout', {
        state: {
          from: '/checkout',
          message: 'Please log in to continue with your purchase.',
        },
      });
      return;
    }
    navigate('/checkout');
  };

  const handleGalleryTouchStart = (e) => {
    galleryTouchStartX.current = e.touches[0].clientX;
  };

  const handleGalleryTouchEnd = (e) => {
    if (galleryTouchStartX.current === null || !product.images?.length) return;
    const diff = galleryTouchStartX.current - e.changedTouches[0].clientX;
    if (Math.abs(diff) > 40 && product.images.length > 1) {
      if (diff > 0) setActiveImageIdx((i) => (i + 1) % product.images.length);
      else setActiveImageIdx((i) => (i - 1 + product.images.length) % product.images.length);
    }
    galleryTouchStartX.current = null;
  };

  return (
    <main className="max-w-[1440px] mx-auto px-4 sm:px-6 lg:px-10 pt-6 pb-24 sm:py-12 lg:py-16">
      {/* Breadcrumb */}
      <nav
        aria-label="Breadcrumb"
        className="text-[11px] uppercase tracking-[0.18em] text-[#282521]/55 mb-8 flex flex-wrap items-center gap-2"
      >
        <Link to="/" className="hover:text-[#AD9065]">
          Home
        </Link>
        <span>/</span>
        {categoryObj && (
          <>
            <Link to={`/collections/${categoryObj.slug}`} className="hover:text-[#AD9065]">
              {categoryObj.name}
            </Link>
            <span>/</span>
          </>
        )}
        <span className="text-[#282521]">{product.name}</span>
      </nav>

      {/* Main Product Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-16">
        {/* Image Gallery: Click to View Full Image + Swipe Buttons */}
        <div className="lg:col-span-7 space-y-4">
          <div
            onClick={() => setLightboxOpen(true)}
            onTouchStart={handleGalleryTouchStart}
            onTouchEnd={handleGalleryTouchEnd}
            className="relative aspect-[3/4] sm:aspect-[4/5] w-full overflow-hidden bg-[#E4D7C5]/35 cursor-pointer group"
          >
            <img
              src={product.images[activeImageIdx]}
              alt={product.name}
              className="w-full h-full object-cover transition-transform duration-300 group-hover:scale-[1.02]"
            />
            {product.hasWatermark && <ProductWatermark />}
            {product.images.length > 1 && (
              <>
                <button
                  type="button"
                  onClick={(e) => {
                    e.stopPropagation();
                    setActiveImageIdx((i) => (i - 1 + product.images.length) % product.images.length);
                  }}
                  aria-label="Previous image"
                  className="absolute left-3 top-1/2 -translate-y-1/2 w-10 h-10 rounded-full bg-[#FCFAF7]/92 backdrop-blur-sm border border-[#292622]/15 flex items-center justify-center text-[#111111] hover:bg-[#111111] hover:text-[#FCFAF7] active:scale-95 transition-all shadow-sm z-10"
                >
                  <ChevronLeft className="w-5 h-5 stroke-[1.75]" />
                </button>
                <button
                  type="button"
                  onClick={(e) => {
                    e.stopPropagation();
                    setActiveImageIdx((i) => (i + 1) % product.images.length);
                  }}
                  aria-label="Next image"
                  className="absolute right-3 top-1/2 -translate-y-1/2 w-10 h-10 rounded-full bg-[#FCFAF7]/92 backdrop-blur-sm border border-[#292622]/15 flex items-center justify-center text-[#111111] hover:bg-[#111111] hover:text-[#FCFAF7] active:scale-95 transition-all shadow-sm z-10"
                >
                  <ChevronRight className="w-5 h-5 stroke-[1.75]" />
                </button>
                <div className="md:hidden absolute bottom-3 left-1/2 -translate-x-1/2 flex items-center gap-1.5 px-2.5 py-1 bg-[#F8F5EF]/85 rounded-full">
                  {product.images.map((_, idx) => (
                    <span
                      key={idx}
                      className={`h-1.5 rounded-full transition-all ${
                        activeImageIdx === idx ? 'w-4 bg-[#282521]' : 'w-1.5 bg-[#282521]/35'
                      }`}
                    />
                  ))}
                </div>
              </>
            )}
            <span className="flex absolute bottom-3 right-3 sm:bottom-4 sm:right-4 px-2.5 py-1.5 bg-[#F8F5EF]/92 backdrop-blur-sm text-[10px] uppercase tracking-[0.14em] text-[#111111] items-center gap-1.5 pointer-events-none rounded-sm shadow-sm">
              <Maximize2 className="w-3.5 h-3.5 stroke-[1.6]" />
              <span>Full View</span>
            </span>
          </div>

          {product.images.length > 1 && (
            <div className="grid grid-cols-4 gap-3">
              {product.images.map((img, idx) => (
                <button
                  key={idx}
                  type="button"
                  onClick={() => setActiveImageIdx(idx)}
                  className={`aspect-[3/4] overflow-hidden border transition-colors ${
                    activeImageIdx === idx ? 'border-[#282521]' : 'border-transparent opacity-65 hover:opacity-100'
                  }`}
                >
                  <img src={img} alt={`${product.name} view ${idx + 1}`} className="w-full h-full object-cover" />
                </button>
              ))}
            </div>
          )}
        </div>

        {/* Product Specifications & Actions */}
        <div className="lg:col-span-5 space-y-7">
          <div className="border-b border-[#282521]/10 pb-6 space-y-3">
            <div className="flex items-center justify-between">
              <p className="text-[11px] uppercase tracking-[0.22em] text-[#AD9065]">
                {categoryObj?.name}
              </p>
              <span
                className={`text-[11px] uppercase tracking-[0.14em] flex items-center gap-1.5 ${
                  product.inStock ? 'text-[#282521]/75' : 'text-[#282521]/45'
                }`}
              >
                {product.inStock ? (
                  <>
                    <Check className="w-3.5 h-3.5 text-[#AD9065]" /> In Stock ({product.stockQty}{' '}
                    {getUnitLabel(product.sellingUnit, product.stockQty)} available)
                  </>
                ) : (
                  'Currently Out of Stock'
                )}
              </span>
            </div>

            <h1 className="font-serif text-3xl sm:text-4xl lg:text-[42px] leading-[1.12] text-[#282521] font-normal">
              {product.name}
            </h1>

            <p className="text-xl sm:text-2xl text-[#282521] font-light">
              {formatPrice(product.price)}{' '}
              <span className="text-xs uppercase tracking-[0.14em] text-[#282521]/60">
                / {product.sellingUnit}
              </span>
            </p>
          </div>

          <p className="text-sm leading-relaxed text-[#282521]/80">{product.description}</p>

          {/* Color Swatches */}
          {product.colors?.length > 0 && (
            <div>
              <p className="text-xs uppercase tracking-[0.16em] text-[#282521]/70 mb-3">
                Color: <span className="text-[#282521] font-medium">{selectedColor?.name}</span>
              </p>
              <div className="flex items-center gap-3">
                {product.colors.map((c) => (
                  <button
                    key={c.name}
                    type="button"
                    onClick={() => setSelectedColor(c)}
                    className={`w-7 h-7 rounded-full border transition-all ${
                      selectedColor?.name === c.name
                        ? 'border-[#282521] ring-1 ring-[#AD9065] ring-offset-2 ring-offset-[#F8F5EF]'
                        : 'border-[#282521]/25'
                    }`}
                    style={{ backgroundColor: c.hex }}
                    aria-label={`Select ${c.name}`}
                  />
                ))}
              </div>
            </div>
          )}

          {/* Quantity & Live Total Price */}
          <div className="p-5 bg-[#E4D7C5]/30 border border-[#282521]/10 space-y-4">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-xs uppercase tracking-[0.16em] text-[#282521]">
                  Select Quantity ({getUnitLabel(product.sellingUnit, quantity)})
                </p>
                {product.isDecimalAllowed && (
                  <p className="text-[11px] text-[#282521]/60 mt-0.5">
                    Minimum order: {min} {getUnitLabel(product.sellingUnit, min)} · Increments of{' '}
                    {step} {product.sellingUnit}
                  </p>
                )}
              </div>
              <div className="text-right">
                <p className="text-[10px] uppercase tracking-[0.16em] text-[#282521]/60">Total</p>
                <p className="font-serif text-2xl text-[#282521]">{formatPrice(totalPrice)}</p>
              </div>
            </div>

            <div className="flex items-center gap-3">
              <div className="inline-flex items-center border border-[#282521]/25 bg-[#F8F5EF]">
                <button
                  type="button"
                  onClick={() => setQuantity((q) => Math.max(min, Number((q - step).toFixed(2))))}
                  aria-label="Decrease quantity"
                  className="px-4 py-3 text-[#282521] hover:bg-[#E4D7C5]/40"
                >
                  <Minus className="w-3.5 h-3.5" />
                </button>
                <input
                  type="number"
                  step={step}
                  min={min}
                  value={quantity}
                  onChange={handleQuantityInput}
                  aria-label="Quantity"
                  className="w-20 text-center bg-transparent text-sm font-medium text-[#282521] focus:outline-none"
                />
                <button
                  type="button"
                  onClick={() => setQuantity((q) => Number((q + step).toFixed(2)))}
                  aria-label="Increase quantity"
                  className="px-4 py-3 text-[#282521] hover:bg-[#E4D7C5]/40"
                >
                  <Plus className="w-3.5 h-3.5" />
                </button>
              </div>
              <span className="text-xs uppercase tracking-[0.14em] text-[#282521]/65">
                {getUnitLabel(product.sellingUnit, quantity)}
              </span>
            </div>
          </div>

          {/* Primary Actions */}
          <div className="space-y-3 pt-1">
            <div className="flex gap-3">
              <button
                type="button"
                disabled={!product.inStock}
                onClick={handleAddToBag}
                className="flex-1 py-4 min-h-[44px] bg-[#292622] text-[#FCFAF7] text-xs uppercase tracking-[0.2em] hover:bg-[#651728] active:scale-[0.98] disabled:opacity-40 transition-all"
              >
                {!product.inStock ? 'Out of Stock' : addedFeedback ? 'Added to Bag ✓' : 'Add to Bag'}
              </button>
              <button
                type="button"
                onClick={() => toggleWishlist(product)}
                aria-label="Save to wishlist"
                className="px-5 border border-[#282521]/25 flex items-center justify-center hover:border-[#AD9065] transition-colors"
              >
                <Heart
                  className={`w-4 h-4 stroke-[1.5] ${
                    wishlisted ? 'fill-[#AD9065] text-[#AD9065]' : 'text-[#282521]'
                  }`}
                />
              </button>
            </div>

            <button
              type="button"
              disabled={!product.inStock}
              onClick={handleBuyNow}
              className="w-full py-3.5 min-h-[44px] bg-[#651728] text-[#FCFAF7] text-xs uppercase tracking-[0.2em] font-medium hover:bg-[#48101D] active:scale-[0.98] disabled:opacity-40 transition-all cursor-pointer"
            >
              Buy Now
            </button>

            {siteConfig.whatsapp.enabled && (
              <a
                href={whatsappUrl}
                target="_blank"
                rel="noreferrer"
                onClick={(e) => {
                  if (!user) {
                    e.preventDefault();
                    addToBag(product, quantity, selectedColor, null, { openDrawer: false });
                    navigate('/login?redirect=%2Fcheckout&reason=checkout', {
                      state: {
                        from: '/checkout',
                        message: 'Please log in to continue with your purchase.',
                      },
                    });
                  }
                }}
                className="w-full py-3.5 border border-[#282521]/25 text-[#282521] text-xs uppercase tracking-[0.18em] flex items-center justify-center gap-2 hover:border-[#282521] transition-colors"
              >
                <MessageCircle className="w-4 h-4 stroke-[1.5]" />
                WhatsApp Order Enquiry
              </a>
            )}
          </div>

          {/* Material & Care Specifications */}
          <div className="border-t border-[#282521]/10 pt-6 space-y-4 text-xs sm:text-sm">
            <div className="grid grid-cols-3 gap-2">
              <span className="uppercase tracking-[0.14em] text-[11px] text-[#282521]/55">
                Composition
              </span>
              <span className="col-span-2 text-[#282521]">{product.material}</span>
            </div>
            {product.fabricWidth && (
              <div className="grid grid-cols-3 gap-2">
                <span className="uppercase tracking-[0.14em] text-[11px] text-[#282521]/55">
                  Width / Spec
                </span>
                <span className="col-span-2 text-[#282521]">{product.fabricWidth}</span>
              </div>
            )}
            <div className="grid grid-cols-3 gap-2">
              <span className="uppercase tracking-[0.14em] text-[11px] text-[#282521]/55">
                Care
              </span>
              <span className="col-span-2 text-[#282521]/80">{product.careInstructions}</span>
            </div>
          </div>

          {/* Quick Links: Wash Care & Product Color */}
          <div className="border-t border-[#282521]/10 pt-6 space-y-3">
            <p className="uppercase tracking-[0.18em] text-[11px] font-semibold text-[#651728]">
              Quick Links
            </p>
            <div className="divide-y divide-[#282521]/10 border-y border-[#282521]/10">
              <div>
                <button
                  type="button"
                  onClick={() =>
                    setOpenQuickLink((prev) => (prev === 'wash-care' ? null : 'wash-care'))
                  }
                  aria-expanded={openQuickLink === 'wash-care'}
                  className="w-full py-3.5 flex items-center justify-between text-left text-xs sm:text-sm font-medium text-[#282521] hover:text-[#651728] transition-colors cursor-pointer"
                >
                  <span>Wash Care</span>
                  <ChevronDown
                    className={`w-4 h-4 stroke-[1.6] transition-transform duration-200 ${
                      openQuickLink === 'wash-care'
                        ? 'rotate-180 text-[#651728]'
                        : 'text-[#282521]/60'
                    }`}
                  />
                </button>
                {openQuickLink === 'wash-care' && (
                  <div className="pb-4 space-y-2 text-xs sm:text-sm leading-relaxed text-[#282521]/80">
                    <p>
                      We recommend Dry Cleaning the dress / If washing gentle hand wash using mild
                      detergents only take care while scrubbing and soaking, Dry inside out in
                      shade (No direct sunlight).
                    </p>
                    <p>
                      <span className="font-medium text-[#282521]">For Block Prints:</span> Please
                      soak in salt cold water before washing, Color may bleed a little as fabric is
                      naturally dyed and is hand blocked printed.
                    </p>
                  </div>
                )}
              </div>

              <div>
                <button
                  type="button"
                  onClick={() =>
                    setOpenQuickLink((prev) =>
                      prev === 'product-color' ? null : 'product-color'
                    )
                  }
                  aria-expanded={openQuickLink === 'product-color'}
                  className="w-full py-3.5 flex items-center justify-between text-left text-xs sm:text-sm font-medium text-[#282521] hover:text-[#651728] transition-colors cursor-pointer"
                >
                  <span>Product Color</span>
                  <ChevronDown
                    className={`w-4 h-4 stroke-[1.6] transition-transform duration-200 ${
                      openQuickLink === 'product-color'
                        ? 'rotate-180 text-[#651728]'
                        : 'text-[#282521]/60'
                    }`}
                  />
                </button>
                {openQuickLink === 'product-color' && (
                  <div className="pb-4 text-xs sm:text-sm leading-relaxed text-[#282521]/80">
                    <p>
                      Please keep in mind that our products are professionally photographed under
                      controlled lighting conditions, Slight variations in color may occur
                      depending upon the resolution of your screen and lighting and background
                      conditions. We always try to match the tone as closely as possible to the
                      original product colors.
                    </p>
                  </div>
                )}
              </div>

              <div>
                <Link
                  to="/privacy-policy"
                  className="w-full py-3.5 flex items-center justify-between text-left text-xs sm:text-sm font-medium text-[#282521] hover:text-[#651728] transition-colors"
                >
                  <span>Privacy Policy</span>
                  <ChevronRight className="w-4 h-4 stroke-[1.6] text-[#282521]/60" />
                </Link>
              </div>

              <div>
                <Link
                  to="/terms-of-service"
                  className="w-full py-3.5 flex items-center justify-between text-left text-xs sm:text-sm font-medium text-[#282521] hover:text-[#651728] transition-colors"
                >
                  <span>Terms of Service</span>
                  <ChevronRight className="w-4 h-4 stroke-[1.6] text-[#282521]/60" />
                </Link>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Related Products */}
      {related.length > 0 && (
        <section className="mt-20 lg:mt-28 pt-14 border-t border-[#282521]/10">
          <div className="mb-10">
            <p className="text-[11px] uppercase tracking-[0.22em] text-[#AD9065] mb-2">
              Complementary Pairings
            </p>
            <h2 className="font-serif text-3xl sm:text-4xl text-[#282521] font-normal">
              You May Also Consider
            </h2>
          </div>
          <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-3 sm:gap-5 lg:gap-6">
            {related.map((p) => (
              <ProductCard key={p._id || p.id} product={p} />
            ))}
          </div>
        </section>
      )}
      {/* Mobile Sticky Add to Bag Bar */}
      <div className="md:hidden fixed bottom-0 left-0 right-0 z-30 bg-[#F8F5EF]/95 backdrop-blur-sm border-t border-[#282521]/12 px-4 py-3 pb-[max(0.75rem,env(safe-area-inset-bottom))] flex items-center justify-between gap-4">
        <div className="min-w-0">
          <p className="text-[10px] uppercase tracking-[0.14em] text-[#292622]/60 truncate">
            {quantity} {getUnitLabel(product.sellingUnit, quantity)}
          </p>
          <p className="font-serif text-lg text-[#292622] leading-tight">
            {formatPrice(totalPrice)}
          </p>
        </div>
        <div className="flex items-center gap-2 shrink-0">
          <button
            type="button"
            disabled={!product.inStock}
            onClick={handleAddToBag}
            className="px-3.5 py-3 min-h-[44px] bg-[#292622] text-[#FCFAF7] text-[11px] uppercase tracking-[0.14em] hover:bg-[#651728] active:scale-[0.98] disabled:opacity-40 transition-all"
          >
            {!product.inStock ? 'Out of Stock' : addedFeedback ? 'Added ✓' : 'Add to Bag'}
          </button>
          <button
            type="button"
            disabled={!product.inStock}
            onClick={handleBuyNow}
            className="px-4 py-3 min-h-[44px] bg-[#651728] text-[#FCFAF7] text-[11px] uppercase tracking-[0.14em] font-medium hover:bg-[#48101D] active:scale-[0.98] disabled:opacity-40 transition-all"
          >
            Buy Now
          </button>
        </div>
      </div>
      {/* Flipkart-Style Full-Image Lightbox Viewer */}
      {lightboxOpen && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label={`${product.name} full image view`}
          onClick={() => setLightboxOpen(false)}
          onTouchStart={handleGalleryTouchStart}
          onTouchEnd={handleGalleryTouchEnd}
          className="fixed inset-0 z-50 bg-[#111111]/95 backdrop-blur-sm flex flex-col justify-between p-4 sm:p-6"
        >
          {/* Top Bar */}
          <div className="flex items-center justify-between text-[#FCFAF7] z-10">
            <div className="text-xs uppercase tracking-[0.18em]">
              {product.name}{' '}
              {product.images.length > 1 && (
                <span className="text-[#FCFAF7]/65 ml-2">
                  ({activeImageIdx + 1} / {product.images.length})
                </span>
              )}
            </div>
            <button
              type="button"
              onClick={() => setLightboxOpen(false)}
              aria-label="Close full image view"
              className="w-10 h-10 rounded-full bg-[#FCFAF7]/10 hover:bg-[#FCFAF7]/20 flex items-center justify-center text-[#FCFAF7] transition-colors"
            >
              <X className="w-5 h-5" />
            </button>
          </div>

          {/* Center Full Uncropped Image + Swipe Arrows */}
          <div
            onClick={(e) => e.stopPropagation()}
            className="relative flex-1 flex items-center justify-center my-3 overflow-hidden"
          >
            <div className="relative max-h-full max-w-full flex items-center justify-center">
              <img
                src={product.images[activeImageIdx]}
                alt={`${product.name} full view ${activeImageIdx + 1}`}
                className="max-h-[75vh] sm:max-h-[80vh] max-w-full w-auto object-contain select-none"
              />
              {product.hasWatermark && <ProductWatermark />}
            </div>

            {product.images.length > 1 && (
              <>
                <button
                  type="button"
                  onClick={() =>
                    setActiveImageIdx((i) => (i - 1 + product.images.length) % product.images.length)
                  }
                  aria-label="Previous image"
                  className="absolute left-1 sm:left-4 top-1/2 -translate-y-1/2 w-11 h-11 rounded-full bg-[#FCFAF7]/90 text-[#111111] hover:bg-[#FCFAF7] flex items-center justify-center shadow-lg active:scale-95 transition-all"
                >
                  <ChevronLeft className="w-5 h-5 stroke-[2]" />
                </button>
                <button
                  type="button"
                  onClick={() => setActiveImageIdx((i) => (i + 1) % product.images.length)}
                  aria-label="Next image"
                  className="absolute right-1 sm:right-4 top-1/2 -translate-y-1/2 w-11 h-11 rounded-full bg-[#FCFAF7]/90 text-[#111111] hover:bg-[#FCFAF7] flex items-center justify-center shadow-lg active:scale-95 transition-all"
                >
                  <ChevronRight className="w-5 h-5 stroke-[2]" />
                </button>
              </>
            )}
          </div>

          {/* Bottom Thumbnail Strip */}
          {product.images.length > 1 && (
            <div
              onClick={(e) => e.stopPropagation()}
              className="flex items-center justify-center gap-2.5 overflow-x-auto py-1"
            >
              {product.images.map((img, idx) => (
                <button
                  key={idx}
                  type="button"
                  onClick={() => setActiveImageIdx(idx)}
                  className={`w-14 h-16 shrink-0 overflow-hidden border-2 transition-all ${
                    activeImageIdx === idx
                      ? 'border-[#FCFAF7] opacity-100 scale-105'
                      : 'border-transparent opacity-50 hover:opacity-85'
                  }`}
                >
                  <img src={img} alt="" className="w-full h-full object-cover" />
                </button>
              ))}
            </div>
          )}
        </div>
      )}
    </main>
  );
}
