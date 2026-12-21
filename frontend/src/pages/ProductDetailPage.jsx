import { useState, useEffect, useRef } from 'react';
import { useParams, Link, useNavigate, useLocation } from 'react-router-dom';
import { Minus, Plus, Heart, Maximize2, MessageCircle, Check, ChevronLeft, ChevronRight, ZoomIn, ZoomOut, RotateCcw, X, Share2, Copy } from 'lucide-react';
import { siteConfig } from '../data/siteConfig';
import { useStore } from '../context/StoreContext';
import { cachedApiRequest, getCachedData } from '../services/api';
import ProductCard from '../components/product/ProductCard';
import ProductWatermark from '../components/product/ProductWatermark';
import { usePageMeta } from '../hooks/usePageMeta';
import { buildProductPreviewWhatsAppMessage, getProductShareUrl, getWhatsAppNumber } from '../utils/whatsappPayment';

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
    colors:
      Array.isArray(p.colorVariants) && p.colorVariants.length > 0
        ? p.colorVariants.map((cv) => ({
          name: cv.name,
          hex: cv.hex || '#F4EFE6',
          sku: cv.sku || '',
          price: cv.price !== null && cv.price !== undefined ? Number(cv.price) : null,
          images: (cv.images || [])
            .map((img) => (typeof img === 'string' ? img : img?.url))
            .filter(Boolean),
        }))
        : p.colors?.length
          ? p.colors
          : p.color
            ? [{ name: p.color, hex: p.colorHex || '#F4EFE6', images: [] }]
            : [],
    images: mappedImages.length ? mappedImages : ['/images/cat-fabrics.jpg'],
  };
}

export default function ProductDetailPage() {
  const { slug } = useParams();
  const location = useLocation();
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
          .catch(() => { });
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
              .catch(() => { });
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
  const [quantity, setQuantity] = useState(1);
  const [lightboxOpen, setLightboxOpen] = useState(false);
  const [lightboxZoom, setLightboxZoom] = useState(1);
  const [lightboxOrigin, setLightboxOrigin] = useState({ x: 50, y: 50 });
  const [addedFeedback, setAddedFeedback] = useState(false);
  const [isShareOpen, setIsShareOpen] = useState(false);
  const [copiedLink, setCopiedLink] = useState(false);
  const galleryTouchStartX = useRef(null);
  const shareMenuRef = useRef(null);

  useEffect(() => {
    if (!isShareOpen) return;
    const handleOutsideClick = (e) => {
      if (shareMenuRef.current && !shareMenuRef.current.contains(e.target)) {
        setIsShareOpen(false);
      }
    };
    document.addEventListener('mousedown', handleOutsideClick);
    return () => document.removeEventListener('mousedown', handleOutsideClick);
  }, [isShareOpen]);

  useEffect(() => {
    if (product) {
      const requestedColor = new URLSearchParams(location.search).get('color');
      const matched = requestedColor
        ? (product.colors || []).find(
          (c) => (c.name || '').toLowerCase() === requestedColor.trim().toLowerCase()
        )
        : null;
      setActiveImageIdx(0);
      setSelectedColor(matched || product.colors?.[0] || null);
      setQuantity(product.minOrderQty || 1);
      setLightboxOpen(false);
    }
  }, [product, location.search]);

  useEffect(() => {
    setLightboxZoom(1);
    setLightboxOrigin({ x: 50, y: 50 });
  }, [lightboxOpen, activeImageIdx]);

  const galleryImages =
    selectedColor?.images?.length > 0 ? selectedColor.images : product?.images || [];

  useEffect(() => {
    if (!lightboxOpen) return;
    const onKeyDown = (e) => {
      if (e.key === 'Escape') setLightboxOpen(false);
      else if (e.key === 'ArrowRight' && galleryImages.length > 1) {
        setActiveImageIdx((i) => (i + 1) % galleryImages.length);
      } else if (e.key === 'ArrowLeft' && galleryImages.length > 1) {
        setActiveImageIdx((i) => (i - 1 + galleryImages.length) % galleryImages.length);
      }
    };
    document.body.style.overflow = 'hidden';
    window.addEventListener('keydown', onKeyDown);
    return () => {
      document.body.style.overflow = '';
      window.removeEventListener('keydown', onKeyDown);
    };
  }, [lightboxOpen, galleryImages.length]);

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
  const isAccessoryProduct =
    /accessor|bead/i.test(product.category || '') ||
    /accessor|bead/i.test(product.categoryName || '') ||
    /accessor|bead/i.test(categoryObj?.name || '') ||
    /accessor|bead/i.test(categoryObj?.slug || '');
  const wishlisted = isInWishlist(product.id);
  const step = product.qtyStep || 1;
  const min = product.minOrderQty || 1;
  const activePrice =
    selectedColor?.price !== null && selectedColor?.price !== undefined && !isNaN(selectedColor.price)
      ? Number(selectedColor.price)
      : product.price;
  const activeSku = (selectedColor?.sku || '').trim() || product.sku || '';
  const effectiveProduct =
    activePrice !== product.price || activeSku !== product.sku
      ? { ...product, price: activePrice, sku: activeSku }
      : product;
  const totalPrice = activePrice * quantity;

  const handleQuantityInput = (e) => {
    const val = parseFloat(e.target.value);
    if (!isNaN(val) && val >= min) {
      setQuantity(product.isDecimalAllowed ? Number(val.toFixed(2)) : Math.round(val));
    }
  };

  const waNumber = getWhatsAppNumber(liveSettings, siteConfig.whatsapp.number);
  const whatsappUrl = `https://wa.me/${waNumber}?text=${encodeURIComponent(
    buildProductPreviewWhatsAppMessage({
      product: effectiveProduct,
      quantity,
      unitLabel: getUnitLabel(product.sellingUnit, quantity),
      unitPriceFormatted: formatPrice(activePrice),
      lineTotalFormatted: formatPrice(totalPrice),
      colorName: selectedColor?.name || product.color || 'Standard',
      colorHex: selectedColor?.hex || product.colorHex || '',
    })
  )}`;

  const shareColorName = selectedColor?.name || product.color || 'Standard';
  const shareUrl = getProductShareUrl(product, shareColorName);
  const shareTitle = `${product.name} (${shareColorName}) — ${formatPrice(activePrice)} / ${product.sellingUnit || 'meter'
    }`;
  const shareText = `Check out ${product.name} (${shareColorName}) — ${formatPrice(
    activePrice
  )} / ${product.sellingUnit || 'meter'} at U & A Creations:\n${shareUrl}`;

  const handleShareClick = async () => {
    if (typeof navigator !== 'undefined' && navigator.share) {
      try {
        await navigator.share({
          title: shareTitle,
          text: shareTitle,
          url: shareUrl,
        });
        return;
      } catch (err) {
        if (err?.name === 'AbortError') return;
      }
    }
    setIsShareOpen((prev) => !prev);
  };

  const handleAddToBag = () => {
    addToBag(product, quantity, selectedColor);
    setAddedFeedback(true);
    setTimeout(() => setAddedFeedback(false), 1600);
  };

  const handleBuyNow = () => {
    const buyNowItem = {
      product: effectiveProduct,
      quantity,
      color: selectedColor || {
        name: product.color || 'Standard',
        hex: product.colorHex || '#F4EFE6',
      },
    };
    try {
      sessionStorage.setItem('maison_etoffe_buy_now_v1', JSON.stringify(buyNowItem));
    } catch {
      // ignore storage errors
    }
    addToBag(product, quantity, selectedColor, null, { openDrawer: false });
    if (!user) {
      navigate('/login?redirect=%2Fcheckout%3FbuyNow%3D1&reason=checkout', {
        state: {
          from: '/checkout?buyNow=1',
          message: 'Please log in to continue with your purchase.',
        },
      });
      return;
    }
    navigate('/checkout?buyNow=1', { state: { buyNowItem } });
  };

  const handleGalleryTouchStart = (e) => {
    galleryTouchStartX.current = e.touches[0].clientX;
  };

  const handleGalleryTouchEnd = (e) => {
    if (galleryTouchStartX.current === null || !galleryImages.length) return;
    const diff = galleryTouchStartX.current - e.changedTouches[0].clientX;
    if (Math.abs(diff) > 40 && galleryImages.length > 1) {
      if (diff > 0) setActiveImageIdx((i) => (i + 1) % galleryImages.length);
      else setActiveImageIdx((i) => (i - 1 + galleryImages.length) % galleryImages.length);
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
              src={galleryImages[activeImageIdx] || galleryImages[0]}
              alt={product.name}
              className="w-full h-full object-cover transition-transform duration-300 group-hover:scale-[1.02]"
            />
            <ProductWatermark className="md:translate-y-[256px]" />
            {galleryImages.length > 1 && (
              <>
                <button
                  type="button"
                  onClick={(e) => {
                    e.stopPropagation();
                    setActiveImageIdx((i) => (i - 1 + galleryImages.length) % galleryImages.length);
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
                    setActiveImageIdx((i) => (i + 1) % galleryImages.length);
                  }}
                  aria-label="Next image"
                  className="absolute right-3 top-1/2 -translate-y-1/2 w-10 h-10 rounded-full bg-[#FCFAF7]/92 backdrop-blur-sm border border-[#292622]/15 flex items-center justify-center text-[#111111] hover:bg-[#111111] hover:text-[#FCFAF7] active:scale-95 transition-all shadow-sm z-10"
                >
                  <ChevronRight className="w-5 h-5 stroke-[1.75]" />
                </button>
                <div className="md:hidden absolute bottom-3 left-1/2 -translate-x-1/2 flex items-center gap-1.5 px-2.5 py-1 bg-[#F8F5EF]/85 rounded-full">
                  {galleryImages.map((_, idx) => (
                    <span
                      key={idx}
                      className={`h-1.5 rounded-full transition-all ${activeImageIdx === idx ? 'w-4 bg-[#282521]' : 'w-1.5 bg-[#282521]/35'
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

          {galleryImages.length > 1 && (
            <div className="grid grid-cols-4 gap-3">
              {galleryImages.map((img, idx) => (
                <button
                  key={idx}
                  type="button"
                  onClick={() => setActiveImageIdx(idx)}
                  className={`aspect-[3/4] overflow-hidden border transition-colors ${activeImageIdx === idx ? 'border-[#282521]' : 'border-transparent opacity-65 hover:opacity-100'
                    }`}
                >
                  <img src={img} alt={`${product.name} view ${idx + 1}`} className="w-full h-full object-cover" />
                </button>
              ))}
            </div>
          )}

          {/* Flipkart / Meesho Style Color Variant Thumbnails Under Product Image */}
          {product.colors?.length > 0 && (
            <div className="pt-2 border-t border-[#282521]/10 space-y-2.5">
              <p className="text-[11px] uppercase tracking-[0.16em] text-[#282521]/70">
                Available Colors ({product.colors.length}):{' '}
                <span className="text-[#282521] font-semibold">{selectedColor?.name}</span>
              </p>
              <div className="flex items-stretch gap-2.5 overflow-x-auto pb-1">
                {product.colors.map((c) => {
                  const isSelected = selectedColor?.name === c.name;
                  const thumb = c.images?.[0] || product.images?.[0];
                  return (
                    <button
                      key={`gallery-color-${c.name}`}
                      type="button"
                      onClick={() => {
                        setSelectedColor(c);
                        setActiveImageIdx(0);
                      }}
                      className={`shrink-0 w-16 sm:w-[72px] p-1 border text-center transition-all cursor-pointer bg-[#FCFAF7] ${isSelected
                          ? 'border-[#651728] ring-1 ring-[#651728] bg-[#FDF9F4]'
                          : 'border-[#282521]/18 hover:border-[#282521]/45'
                        }`}
                    >
                      <div className="w-full aspect-[4/5] overflow-hidden bg-[#E4D7C5]/35 mb-1">
                        {thumb ? (
                          <img
                            src={thumb}
                            alt={c.name}
                            className="w-full h-full object-cover"
                          />
                        ) : (
                          <span
                            className="block w-full h-full"
                            style={{ backgroundColor: c.hex || '#F4EFE6' }}
                          />
                        )}
                      </div>
                      <span className="flex items-center justify-center gap-1 text-[10px] font-medium text-[#282521] truncate px-0.5">
                        <span
                          className="w-2 h-2 rounded-full border border-[#282521]/25 shrink-0"
                          style={{ backgroundColor: c.hex || '#F4EFE6' }}
                        />
                        <span className="truncate">{c.name}</span>
                      </span>
                    </button>
                  );
                })}
              </div>
            </div>
          )}

          {activeSku && (
            <div className="pt-2 flex items-center justify-between text-[11px] uppercase tracking-[0.16em] text-[#282521]/65">
              <span>Product Code (SKU)</span>
              <span className="font-mono font-semibold text-[#282521]">{activeSku}</span>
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
                className={`text-[11px] uppercase tracking-[0.14em] flex items-center gap-1.5 ${product.inStock ? 'text-[#282521]/75' : 'text-[#282521]/45'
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
              {formatPrice(activePrice)}{' '}
              <span className="text-xs uppercase tracking-[0.14em] text-[#282521]/60">
                / {product.sellingUnit}
              </span>
            </p>
          </div>

          <p className="text-sm leading-relaxed text-[#282521]/80">{product.description}</p>

          {/* Color Swatches (Flipkart-style: clicking a color switches gallery to that color's images) */}
          {product.colors?.length > 0 && (
            <div>
              <p className="text-xs uppercase tracking-[0.16em] text-[#282521]/70 mb-3">
                Color: <span className="text-[#282521] font-medium">{selectedColor?.name}</span>
              </p>
              <div className="flex flex-wrap items-center gap-3">
                {product.colors.map((c) => {
                  const isSelected = selectedColor?.name === c.name;
                  const thumb = c.images?.[0];
                  return thumb ? (
                    <button
                      key={c.name}
                      type="button"
                      onClick={() => {
                        setSelectedColor(c);
                        setActiveImageIdx(0);
                      }}
                      aria-label={`Select ${c.name}`}
                      className={`flex items-center gap-2 p-1 pr-2.5 border transition-all cursor-pointer ${isSelected
                          ? 'border-[#651728] bg-[#FDF9F4] ring-1 ring-[#651728]'
                          : 'border-[#282521]/20 hover:border-[#282521]/50'
                        }`}
                    >
                      <img
                        src={thumb}
                        alt={c.name}
                        className="w-9 h-11 object-cover bg-[#E4D7C5]/40 shrink-0"
                      />
                      <span className="flex items-center gap-1.5 text-[11px] uppercase tracking-[0.1em] text-[#282521]">
                        <span
                          className="w-2.5 h-2.5 rounded-full border border-[#282521]/20 shrink-0"
                          style={{ backgroundColor: c.hex }}
                        />
                        {c.name}
                      </span>
                    </button>
                  ) : (
                    <button
                      key={c.name}
                      type="button"
                      onClick={() => {
                        setSelectedColor(c);
                        setActiveImageIdx(0);
                      }}
                      className={`w-7 h-7 rounded-full border transition-all cursor-pointer ${isSelected
                          ? 'border-[#282521] ring-1 ring-[#AD9065] ring-offset-2 ring-offset-[#F8F5EF]'
                          : 'border-[#282521]/25'
                        }`}
                      style={{ backgroundColor: c.hex }}
                      aria-label={`Select ${c.name}`}
                    />
                  );
                })}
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
                  className={`w-4 h-4 stroke-[1.5] ${wishlisted ? 'fill-[#AD9065] text-[#AD9065]' : 'text-[#282521]'
                    }`}
                />
              </button>
              <div ref={shareMenuRef} className="relative flex">
                <button
                  type="button"
                  onClick={handleShareClick}
                  title="Share product with friends"
                  aria-label={`Share ${product.name}`}
                  className="px-5 border border-[#282521]/25 flex items-center justify-center text-[#282521] hover:border-[#651728] hover:text-[#651728] transition-colors cursor-pointer"
                >
                  <Share2 className="w-4 h-4 stroke-[1.5]" />
                </button>
                {isShareOpen && (
                  <div className="absolute right-0 top-full mt-2 z-30 w-48 bg-[#FCFAF7] border border-[#282521]/18 shadow-[0_10px_28px_rgba(40,37,33,0.14)] p-1.5 text-[11px]">
                    <a
                      href={`https://wa.me/?text=${encodeURIComponent(shareText)}`}
                      target="_blank"
                      rel="noopener noreferrer"
                      onClick={() => setIsShareOpen(false)}
                      className="flex items-center gap-2 px-2.5 py-2 text-[#282521] hover:bg-[#F5EFE6] transition-colors"
                    >
                      <MessageCircle className="w-3.5 h-3.5 text-emerald-700" />
                      <span>Share on WhatsApp</span>
                    </a>
                    <a
                      href={`https://t.me/share/url?url=${encodeURIComponent(
                        shareUrl
                      )}&text=${encodeURIComponent(shareTitle)}`}
                      target="_blank"
                      rel="noopener noreferrer"
                      onClick={() => setIsShareOpen(false)}
                      className="flex items-center gap-2 px-2.5 py-2 text-[#282521] hover:bg-[#F5EFE6] transition-colors"
                    >
                      <Share2 className="w-3.5 h-3.5 text-sky-700" />
                      <span>Share on Telegram</span>
                    </a>
                    <button
                      type="button"
                      onClick={() => {
                        navigator.clipboard?.writeText(shareUrl).catch(() => { });
                        setCopiedLink(true);
                        setTimeout(() => {
                          setCopiedLink(false);
                          setIsShareOpen(false);
                        }, 1100);
                      }}
                      className="w-full flex items-center gap-2 px-2.5 py-2 text-left text-[#282521] hover:bg-[#F5EFE6] transition-colors cursor-pointer"
                    >
                      {copiedLink ? (
                        <>
                          <Check className="w-3.5 h-3.5 text-emerald-700" />
                          <span>Link Copied!</span>
                        </>
                      ) : (
                        <>
                          <Copy className="w-3.5 h-3.5 text-[#282521]/70" />
                          <span>Copy Product Link</span>
                        </>
                      )}
                    </button>
                  </div>
                )}
              </div>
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
                className="w-full py-3.5 border border-[#282521]/25 text-[#282521] text-xs uppercase tracking-[0.18em] flex items-center justify-center gap-2 hover:border-[#282521] transition-colors"
              >
                <MessageCircle className="w-4 h-4 stroke-[1.5]" />
                WhatsApp Order Enquiry
              </a>
            )}
          </div>

          {/* Wash Care & Product Color (Directly Visible for Non-Accessories) */}
          {!isAccessoryProduct && (
            <div className="border-t border-[#282521]/10 pt-6 space-y-5">
              <div className="space-y-2">
                <h2 className="uppercase tracking-[0.18em] text-[11px] font-semibold text-[#651728]">
                  Wash Care
                </h2>
                <div className="space-y-1.5 text-xs sm:text-sm leading-relaxed text-[#282521]/80">
                  <p>
                    We recommend Dry Cleaning the dress / If washing gentle hand wash using mild
                    detergents only take care while scrubbing and soaking, Dry inside out in shade
                    (No direct sunlight).
                  </p>
                  <p>
                    <span className="font-medium text-[#282521]">For Block Prints:</span> Please
                    soak in salt cold water before washing, Color may bleed a little as fabric is
                    naturally dyed and is hand blocked printed.
                  </p>
                </div>
              </div>

              <div className="space-y-2 pt-4 border-t border-[#282521]/10">
                <h2 className="uppercase tracking-[0.18em] text-[11px] font-semibold text-[#651728]">
                  Product Color
                </h2>
                <p className="text-xs sm:text-sm leading-relaxed text-[#282521]/80">
                  Please keep in mind that our products are professionally photographed under
                  controlled lighting conditions, Slight variations in color may occur depending
                  upon the resolution of your screen and lighting and background conditions. We
                  always try to match the tone as closely as possible to the original product
                  colors.
                </p>
              </div>
            </div>
          )}

          {/* Quick Links */}
          <div className="border-t border-[#282521]/10 pt-6 space-y-3">
            <p className="uppercase tracking-[0.18em] text-[11px] font-semibold text-[#651728]">
              Quick Links
            </p>
            <div className="divide-y divide-[#282521]/10 border-y border-[#282521]/10">
              <div>
                <Link
                  to="/return-policy"
                  className="w-full py-3.5 flex items-center justify-between text-left text-xs sm:text-sm font-medium text-[#282521] hover:text-[#651728] transition-colors"
                >
                  <span>Refund and Return Policy</span>
                  <ChevronRight className="w-4 h-4 stroke-[1.6] text-[#282521]/60" />
                </Link>
              </div>

              <div>
                <Link
                  to="/shipping-policy"
                  className="w-full py-3.5 flex items-center justify-between text-left text-xs sm:text-sm font-medium text-[#282521] hover:text-[#651728] transition-colors"
                >
                  <span>Shipping Policy</span>
                  <ChevronRight className="w-4 h-4 stroke-[1.6] text-[#282521]/60" />
                </Link>
              </div>

              <div>
                <Link
                  to="/contact"
                  className="w-full py-3.5 flex items-center justify-between text-left text-xs sm:text-sm font-medium text-[#282521] hover:text-[#651728] transition-colors"
                >
                  <span>Customer Support</span>
                  <ChevronRight className="w-4 h-4 stroke-[1.6] text-[#282521]/60" />
                </Link>
              </div>

              <div>
                <Link
                  to="/charity"
                  className="w-full py-3.5 flex items-center justify-between text-left text-xs sm:text-sm font-medium text-[#651728] hover:text-[#48101D] transition-colors"
                >
                  <span>Your Order, Their Smile (₹10 Charity)</span>
                  <ChevronRight className="w-4 h-4 stroke-[1.6] text-[#651728]/70" />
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
          <div
            onClick={(e) => e.stopPropagation()}
            className="flex items-center justify-between gap-3 text-[#FCFAF7] z-10"
          >
            <div className="text-xs uppercase tracking-[0.18em] truncate">
              {product.name}{' '}
              {galleryImages.length > 1 && (
                <span className="text-[#FCFAF7]/65 ml-2">
                  ({activeImageIdx + 1} / {galleryImages.length})
                </span>
              )}
            </div>
            <div className="flex items-center gap-2 shrink-0">
              <button
                type="button"
                onClick={() => setLightboxZoom((z) => Math.max(1, Number((z - 0.5).toFixed(1))))}
                disabled={lightboxZoom <= 1}
                aria-label="Zoom out"
                className="w-9 h-9 rounded-full bg-[#FCFAF7]/10 hover:bg-[#FCFAF7]/20 disabled:opacity-35 flex items-center justify-center text-[#FCFAF7] transition-colors"
              >
                <ZoomOut className="w-4 h-4" />
              </button>
              <span className="text-[11px] font-mono w-10 text-center text-[#FCFAF7]/85">
                {lightboxZoom}x
              </span>
              <button
                type="button"
                onClick={() => setLightboxZoom((z) => Math.min(3, Number((z + 0.5).toFixed(1))))}
                disabled={lightboxZoom >= 3}
                aria-label="Zoom in"
                className="w-9 h-9 rounded-full bg-[#FCFAF7]/10 hover:bg-[#FCFAF7]/20 disabled:opacity-35 flex items-center justify-center text-[#FCFAF7] transition-colors"
              >
                <ZoomIn className="w-4 h-4" />
              </button>
              {lightboxZoom > 1 && (
                <button
                  type="button"
                  onClick={() => {
                    setLightboxZoom(1);
                    setLightboxOrigin({ x: 50, y: 50 });
                  }}
                  aria-label="Reset zoom"
                  className="w-9 h-9 rounded-full bg-[#FCFAF7]/10 hover:bg-[#FCFAF7]/20 flex items-center justify-center text-[#FCFAF7] transition-colors"
                >
                  <RotateCcw className="w-4 h-4" />
                </button>
              )}
              <button
                type="button"
                onClick={() => setLightboxOpen(false)}
                aria-label="Close full image view"
                className="w-10 h-10 rounded-full bg-[#FCFAF7]/10 hover:bg-[#FCFAF7]/20 flex items-center justify-center text-[#FCFAF7] transition-colors ml-1"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
          </div>

          {/* Center Full Uncropped Image + Zoom/Pan + Swipe Arrows */}
          <div
            onClick={(e) => e.stopPropagation()}
            onWheel={(e) => {
              e.preventDefault();
              setLightboxZoom((z) =>
                e.deltaY < 0
                  ? Math.min(3, Number((z + 0.25).toFixed(2)))
                  : Math.max(1, Number((z - 0.25).toFixed(2)))
              );
            }}
            className="relative flex-1 flex items-center justify-center my-3 overflow-hidden"
          >
            <div
              onClick={(e) => {
                const rect = e.currentTarget.getBoundingClientRect();
                const x = Math.max(0, Math.min(100, ((e.clientX - rect.left) / rect.width) * 100));
                const y = Math.max(0, Math.min(100, ((e.clientY - rect.top) / rect.height) * 100));
                setLightboxOrigin({ x, y });
                setLightboxZoom((z) => (z > 1 ? 1 : 2));
              }}
              onMouseMove={(e) => {
                if (lightboxZoom <= 1) return;
                const rect = e.currentTarget.getBoundingClientRect();
                const x = Math.max(0, Math.min(100, ((e.clientX - rect.left) / rect.width) * 100));
                const y = Math.max(0, Math.min(100, ((e.clientY - rect.top) / rect.height) * 100));
                setLightboxOrigin({ x, y });
              }}
              onTouchMove={(e) => {
                if (lightboxZoom <= 1 || !e.touches[0]) return;
                const rect = e.currentTarget.getBoundingClientRect();
                const x = Math.max(
                  0,
                  Math.min(100, ((e.touches[0].clientX - rect.left) / rect.width) * 100)
                );
                const y = Math.max(
                  0,
                  Math.min(100, ((e.touches[0].clientY - rect.top) / rect.height) * 100)
                );
                setLightboxOrigin({ x, y });
              }}
              className={`relative max-h-full max-w-full flex items-center justify-center overflow-hidden ${lightboxZoom > 1 ? 'cursor-zoom-out' : 'cursor-zoom-in'
                }`}
            >
              <img
                src={galleryImages[activeImageIdx] || galleryImages[0]}
                alt={`${product.name} full view ${activeImageIdx + 1}`}
                style={{
                  transform: `scale(${lightboxZoom})`,
                  transformOrigin: `${lightboxOrigin.x}% ${lightboxOrigin.y}%`,
                }}
                className="max-h-[75vh] sm:max-h-[80vh] max-w-full w-auto object-contain select-none transition-transform duration-200 ease-out"
              />
              <ProductWatermark className="md:translate-y-[256px]" />
            </div>

            {galleryImages.length > 1 && (
              <>
                <button
                  type="button"
                  onClick={() =>
                    setActiveImageIdx((i) => (i - 1 + galleryImages.length) % galleryImages.length)
                  }
                  aria-label="Previous image"
                  className="absolute left-1 sm:left-4 top-1/2 -translate-y-1/2 w-11 h-11 rounded-full bg-[#FCFAF7]/90 text-[#111111] hover:bg-[#FCFAF7] flex items-center justify-center shadow-lg active:scale-95 transition-all"
                >
                  <ChevronLeft className="w-5 h-5 stroke-[2]" />
                </button>
                <button
                  type="button"
                  onClick={() => setActiveImageIdx((i) => (i + 1) % galleryImages.length)}
                  aria-label="Next image"
                  className="absolute right-1 sm:right-4 top-1/2 -translate-y-1/2 w-11 h-11 rounded-full bg-[#FCFAF7]/90 text-[#111111] hover:bg-[#FCFAF7] flex items-center justify-center shadow-lg active:scale-95 transition-all"
                >
                  <ChevronRight className="w-5 h-5 stroke-[2]" />
                </button>
              </>
            )}
          </div>

          {/* Bottom Thumbnail Strip */}
          {galleryImages.length > 1 && (
            <div
              onClick={(e) => e.stopPropagation()}
              className="flex items-center justify-center gap-2.5 overflow-x-auto py-1"
            >
              {galleryImages.map((img, idx) => (
                <button
                  key={idx}
                  type="button"
                  onClick={() => setActiveImageIdx(idx)}
                  className={`w-14 h-16 shrink-0 overflow-hidden border-2 transition-all ${activeImageIdx === idx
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
