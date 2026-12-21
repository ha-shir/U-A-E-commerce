import { useState, useMemo } from 'react';
import { Link } from 'react-router-dom';
import { Heart, ShoppingCart } from 'lucide-react';
import { useStore } from '../../context/StoreContext';
import ProductWatermark from './ProductWatermark';

const UNIT_SHORT_MAP = {
  meter: 'm',
  piece: 'pc',
  pack: 'pack',
  scoop: 'scoop',
  roll: 'roll',
  gram: 'g',
  kilogram: 'kg',
  other: 'unit',
};

function optimizeCloudinaryUrl(url) {
  if (!url || !url.includes('res.cloudinary.com') || url.includes('/upload/f_auto')) {
    return url;
  }
  return url.replace('/upload/', '/upload/f_auto,q_auto,w_700,c_fill,ar_4:5/');
}

export function ProductCardSkeleton() {
  return (
    <div className="rounded-[12px] overflow-hidden bg-white border border-[#E9DFD1]/80 shadow-[0_4px_18px_rgba(41,38,34,0.05)] animate-pulse">
      <div className="aspect-[4/5] w-full bg-[#E9DFD1]/55" />
      <div className="p-3.5 sm:p-4 space-y-3">
        <div className="space-y-1.5 min-h-[2.6em]">
          <div className="h-4 bg-[#E9DFD1]/60 rounded w-4/5" />
          <div className="h-4 bg-[#E9DFD1]/45 rounded w-2/3" />
        </div>
        <div className="flex items-center justify-between pt-1">
          <div className="h-4 bg-[#E9DFD1]/60 rounded w-20" />
          <div className="h-8 w-11 rounded-full bg-[#651728]/20" />
        </div>
      </div>
    </div>
  );
}

export default function ProductCard({ product }) {
  const { formatPrice, addToBag, toggleWishlist, isInWishlist } = useStore();

  const productId = product.id || product._id;
  const wishlisted = isInWishlist(productId);

  const colorSwatches = useMemo(() => {
    if (Array.isArray(product.colorVariants) && product.colorVariants.length > 0) {
      return product.colorVariants.map((cv) => ({
        name: cv.name,
        hex: cv.hex || '#F4EFE6',
        sku: cv.sku || '',
        price: cv.price !== null && cv.price !== undefined ? Number(cv.price) : null,
        images: (cv.images || [])
          .map((img) => (typeof img === 'string' ? img : img?.url))
          .filter(Boolean),
      }));
    }
    if (Array.isArray(product.colors) && product.colors.length > 0) {
      return product.colors.map((c) => ({
        name: c.name,
        hex: c.hex || '#F4EFE6',
        sku: c.sku || '',
        price: c.price !== null && c.price !== undefined ? Number(c.price) : null,
        images: (c.images || [])
          .map((img) => (typeof img === 'string' ? img : img?.url))
          .filter(Boolean),
      }));
    }
    if (product.color) {
      return [{ name: product.color, hex: product.colorHex || '#F4EFE6', images: [] }];
    }
    return [];
  }, [product]);

  const [selectedColorIdx, setSelectedColorIdx] = useState(0);
  const activeSwatch = colorSwatches[selectedColorIdx] || null;
  const productUrl = activeSwatch?.name
    ? `/products/${product.slug}?color=${encodeURIComponent(activeSwatch.name)}`
    : `/products/${product.slug}`;

  const rawPrimary =
    activeSwatch?.images?.[0] ||
    (typeof product.images?.[0] === 'string'
      ? product.images[0]
      : product.images?.[0]?.url || '/images/cat-fabrics.jpg');
  const rawSecondary =
    (activeSwatch?.images?.length > 0
      ? activeSwatch.images[1] || ''
      : typeof product.images?.[1] === 'string'
        ? product.images[1]
        : product.images?.[1]?.url || '');

  const primaryImg = optimizeCloudinaryUrl(rawPrimary);
  const secondaryImg = rawSecondary ? optimizeCloudinaryUrl(rawSecondary) : '';

  const hasCustomColorPrice =
    activeSwatch?.price !== null && activeSwatch?.price !== undefined && !isNaN(activeSwatch.price);
  const regularPrice = product.regularPrice ?? product.price ?? 0;
  const hasDiscount =
    !hasCustomColorPrice &&
    product.salePrice !== null &&
    product.salePrice !== undefined &&
    product.salePrice < regularPrice;
  const displayPrice = hasCustomColorPrice
    ? activeSwatch.price
    : hasDiscount
      ? product.salePrice
      : product.price ?? regularPrice;

  const shortUnit =
    UNIT_SHORT_MAP[product.sellingUnit] || product.customUnitLabel || product.sellingUnit || 'm';

  return (
    <article className="group flex flex-col w-full h-full rounded-[12px] overflow-hidden bg-[#FFFFFF] border border-[#E9DFD1]/80 shadow-[0_6px_22px_rgba(41,38,34,0.05)] hover:shadow-[0_12px_30px_rgba(41,38,34,0.09)] active:scale-[0.985] transition-all duration-300 ease-out">
      {/* 4:5 Portrait Image Container */}
      <div className="relative aspect-[4/5] w-full overflow-hidden bg-[#F5F0E8]">
        <Link to={productUrl} className="block w-full h-full">
          <img
            src={primaryImg}
            alt={product.name}
            loading="lazy"
            className={`w-full h-full object-cover object-center transition-all duration-[450ms] ease-out group-hover:scale-[1.03] ${
              secondaryImg ? 'group-hover:opacity-0' : ''
            }`}
          />
          {secondaryImg && (
            <img
              src={secondaryImg}
              alt={`${product.name} alternate view`}
              loading="lazy"
              className="absolute inset-0 w-full h-full object-cover object-center opacity-0 transition-all duration-[450ms] ease-out group-hover:opacity-100 group-hover:scale-[1.03]"
            />
          )}
          <ProductWatermark subtle />
        </Link>

        {/* Minimal Status / Dyeable Badge */}
        {!product.inStock ? (
          <span className="absolute top-2.5 left-2.5 px-2.5 py-1 rounded-full bg-[#292622]/85 text-[#FCFAF7] text-[10px] uppercase tracking-[0.14em] font-medium">
            Sold Out
          </span>
        ) : product.isDyeable ? (
          <span className="absolute top-2.5 left-2.5 px-2.5 py-1 rounded-full bg-[#FCFAF7]/92 text-[#651728] border border-[#B89A68]/35 text-[10px] uppercase tracking-[0.14em] font-medium">
            Dyeable
          </span>
        ) : null}

        {/* Wishlist Heart Button */}
        <button
          type="button"
          onClick={(e) => {
            e.preventDefault();
            e.stopPropagation();
            toggleWishlist({ ...product, id: productId });
          }}
          aria-label={wishlisted ? `Remove ${product.name} from wishlist` : `Add ${product.name} to wishlist`}
          className="absolute top-2.5 right-2.5 w-8 h-8 rounded-full bg-[#FCFAF7]/95 hover:bg-[#FFFFFF] shadow-[0_2px_8px_rgba(41,38,34,0.12)] flex items-center justify-center text-[#292622] transition-transform duration-200 hover:scale-105 active:scale-95 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#B89A68] cursor-pointer"
        >
          <Heart
            className={`w-4 h-4 transition-colors ${
              wishlisted
                ? 'fill-[#651728] text-[#651728]'
                : 'stroke-[1.7] text-[#292622]'
            }`}
          />
        </button>
      </div>

      {/* Card Details */}
      <div className="flex flex-col flex-1 justify-between p-3 sm:p-4 bg-[#FFFFFF] text-left">
        <div>
          <Link to={productUrl} className="block">
            <h3 className="font-serif text-[15.5px] sm:text-[18px] font-medium leading-[1.3] text-[#292622] line-clamp-2 min-h-[2.6em] group-hover:text-[#111111] transition-colors">
              {product.name}
            </h3>
          </Link>

          {colorSwatches.length > 0 && (
            <div className="mt-2 space-y-1">
              <div className="flex items-center flex-wrap gap-1.5">
                {colorSwatches.slice(0, 7).map((swatch, idx) => {
                  const isSelected = idx === selectedColorIdx;
                  return (
                    <button
                      key={`${swatch.name}-${idx}`}
                      type="button"
                      onClick={(e) => {
                        e.preventDefault();
                        e.stopPropagation();
                        setSelectedColorIdx(idx);
                      }}
                      title={swatch.name}
                      aria-label={`Select color ${swatch.name}`}
                      aria-pressed={isSelected}
                      className={`w-4 h-4 rounded-full transition-all cursor-pointer ${
                        isSelected
                          ? 'ring-1 ring-offset-1 ring-[#651728] border border-[#651728] scale-110'
                          : 'border border-[#282521]/25 hover:scale-110'
                      }`}
                      style={{ backgroundColor: swatch.hex || '#F4EFE6' }}
                    />
                  );
                })}
                {colorSwatches.length > 7 && (
                  <span className="text-[10px] text-[#292622]/55 pl-0.5">
                    +{colorSwatches.length - 7}
                  </span>
                )}
              </div>
              {activeSwatch?.name && (
                <p className="text-[11px] text-[#292622]/65 truncate">
                  {activeSwatch.name}
                  {colorSwatches.length > 1 ? ` · ${colorSwatches.length} Colors` : ''}
                </p>
              )}
            </div>
          )}
        </div>

        <div className="flex items-center justify-between gap-2 mt-2.5 sm:mt-3 pt-2 border-t border-[#F5F0E8]">
          <div className="flex items-baseline gap-1.5 flex-wrap">
            <p className="font-sans text-[14px] sm:text-[15.5px] font-semibold text-[#292622] tracking-tight">
              {formatPrice(displayPrice)}{' '}
              <span className="text-[10.5px] sm:text-[11px] font-normal text-[#292622]/60">
                / {shortUnit}
              </span>
            </p>
            {hasDiscount && (
              <span className="text-[11px] text-[#292622]/45 line-through">
                {formatPrice(regularPrice)}
              </span>
            )}
          </div>

          <button
            type="button"
            disabled={!product.inStock}
            onClick={() =>
              addToBag(
                {
                  ...product,
                  id: productId,
                  price: displayPrice,
                  sku: activeSwatch?.sku || product.sku,
                },
                product.minOrderQty || product.minOrderQuantity || 1,
                activeSwatch || product.colors?.[0]
              )
            }
            aria-label={`Add ${product.name} to bag`}
            className="h-[30px] sm:h-[32px] px-3 sm:px-3.5 rounded-full bg-[#651728] hover:bg-[#48101D] disabled:bg-[#C5B6A5] text-white inline-flex items-center justify-center shadow-[0_3px_10px_rgba(101,23,40,0.18)] transition-all duration-200 active:scale-95 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#B89A68] cursor-pointer shrink-0"
          >
            <ShoppingCart className="w-3.5 h-3.5 sm:w-4 sm:h-4 stroke-[1.85]" />
          </button>
        </div>
      </div>
    </article>
  );
}
