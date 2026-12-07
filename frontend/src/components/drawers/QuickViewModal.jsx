import { useState, useEffect } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { X, Minus, Plus, ArrowRight } from 'lucide-react';
import { AnimatePresence, motion } from 'framer-motion';
import { useStore } from '../../context/StoreContext';

export default function QuickViewModal() {
  const navigate = useNavigate();
  const {
    user,
    quickViewProduct,
    setQuickViewProduct,
    addToBag,
    formatPrice,
    getUnitLabel,
  } = useStore();

  const [selectedColor, setSelectedColor] = useState(null);
  const [quantity, setQuantity] = useState(1);

  useEffect(() => {
    if (quickViewProduct) {
      setSelectedColor(quickViewProduct.colors?.[0] || null);
      setQuantity(quickViewProduct.minOrderQty || 1);
    }
  }, [quickViewProduct]);

  if (!quickViewProduct) return null;

  const step = quickViewProduct.qtyStep || 1;
  const min = quickViewProduct.minOrderQty || 1;
  const totalPrice = quickViewProduct.price * quantity;

  return (
    <AnimatePresence>
      <motion.div
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        exit={{ opacity: 0 }}
        onClick={() => setQuickViewProduct(null)}
        className="fixed inset-0 bg-[#282521]/50 backdrop-blur-[2px] z-50 flex items-center justify-center p-4"
      >
        <motion.div
          initial={{ opacity: 0, scale: 0.97, y: 10 }}
          animate={{ opacity: 1, scale: 1, y: 0 }}
          exit={{ opacity: 0, scale: 0.97, y: 10 }}
          transition={{ duration: 0.25 }}
          onClick={(e) => e.stopPropagation()}
          className="bg-[#F8F5EF] w-full max-w-3xl grid grid-cols-1 md:grid-cols-2 overflow-hidden border border-[#282521]/12"
        >
          <div className="aspect-[3/4] md:aspect-auto bg-[#E4D7C5]/40">
            <img
              src={quickViewProduct.images[0]}
              alt={quickViewProduct.name}
              className="w-full h-full object-cover"
            />
          </div>

          <div className="p-6 sm:p-8 flex flex-col justify-between relative">
            <button
              type="button"
              onClick={() => setQuickViewProduct(null)}
              aria-label="Close quick view"
              className="absolute top-4 right-4 p-2 text-[#282521]/70 hover:text-[#282521]"
            >
              <X className="w-5 h-5 stroke-[1.5]" />
            </button>

            <div className="space-y-4">
              <p className="text-[11px] uppercase tracking-[0.2em] text-[#AD9065]">
                {quickViewProduct.category}
              </p>
              <h2 className="font-serif text-2xl sm:text-3xl text-[#282521] pr-6">
                {quickViewProduct.name}
              </h2>
              <p className="text-base text-[#282521]">
                {formatPrice(quickViewProduct.price)}{' '}
                <span className="text-xs uppercase tracking-[0.12em] text-[#282521]/60">
                  / {quickViewProduct.sellingUnit}
                </span>
              </p>
              <p className="text-xs sm:text-sm leading-relaxed text-[#282521]/75">
                {quickViewProduct.description}
              </p>

              {/* Color Swatches */}
              {quickViewProduct.colors?.length > 0 && (
                <div className="pt-2">
                  <p className="text-xs uppercase tracking-[0.14em] text-[#282521]/70 mb-2">
                    Shade: <span className="text-[#282521]">{selectedColor?.name}</span>
                  </p>
                  <div className="flex items-center gap-2.5">
                    {quickViewProduct.colors.map((c) => (
                      <button
                        key={c.name}
                        type="button"
                        onClick={() => setSelectedColor(c)}
                        className={`w-6 h-6 rounded-full border ${
                          selectedColor?.name === c.name
                            ? 'border-[#282521] ring-1 ring-[#AD9065] ring-offset-2 ring-offset-[#F8F5EF]'
                            : 'border-[#282521]/25'
                        }`}
                        style={{ backgroundColor: c.hex }}
                        aria-label={c.name}
                      />
                    ))}
                  </div>
                </div>
              )}

              {/* Quantity */}
              <div className="pt-2">
                <div className="flex items-center justify-between mb-2">
                  <span className="text-xs uppercase tracking-[0.14em] text-[#282521]/70">
                    Quantity ({getUnitLabel(quickViewProduct.sellingUnit, quantity)})
                  </span>
                  <span className="text-xs font-medium text-[#282521]">
                    Total: {formatPrice(totalPrice)}
                  </span>
                </div>
                <div className="inline-flex items-center border border-[#282521]/25">
                  <button
                    type="button"
                    onClick={() => setQuantity((q) => Math.max(min, Number((q - step).toFixed(2))))}
                    className="px-3.5 py-2.5 text-[#282521] hover:bg-[#E4D7C5]/40"
                    aria-label="Decrease quantity"
                  >
                    <Minus className="w-3.5 h-3.5" />
                  </button>
                  <span className="px-5 text-sm font-medium text-[#282521]">{quantity}</span>
                  <button
                    type="button"
                    onClick={() => setQuantity((q) => Number((q + step).toFixed(2)))}
                    className="px-3.5 py-2.5 text-[#282521] hover:bg-[#E4D7C5]/40"
                    aria-label="Increase quantity"
                  >
                    <Plus className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>
            </div>

            <div className="pt-6 space-y-3">
              <div className="grid grid-cols-2 gap-3">
                <button
                  type="button"
                  disabled={!quickViewProduct.inStock}
                  onClick={() => {
                    addToBag(quickViewProduct, quantity, selectedColor);
                    setQuickViewProduct(null);
                  }}
                  className="w-full py-3.5 bg-[#292622] text-[#FCFAF7] text-xs uppercase tracking-[0.18em] hover:bg-[#651728] disabled:opacity-40 transition-colors cursor-pointer"
                >
                  {quickViewProduct.inStock ? 'Add to Bag' : 'Out of Stock'}
                </button>
                <button
                  type="button"
                  disabled={!quickViewProduct.inStock}
                  onClick={() => {
                    addToBag(quickViewProduct, quantity, selectedColor, null, { openDrawer: false });
                    setQuickViewProduct(null);
                    if (!user) {
                      navigate('/login?redirect=%2Fcheckout&reason=checkout', {
                        state: {
                          from: '/checkout',
                          message: 'Please log in to continue with your purchase.',
                        },
                      });
                    } else {
                      navigate('/checkout');
                    }
                  }}
                  className="w-full py-3.5 bg-[#651728] text-[#FCFAF7] text-xs uppercase tracking-[0.18em] font-medium hover:bg-[#48101D] disabled:opacity-40 transition-colors cursor-pointer"
                >
                  Buy Now
                </button>
              </div>
              <Link
                to={`/products/${quickViewProduct.slug}`}
                onClick={() => setQuickViewProduct(null)}
                className="inline-flex items-center justify-center gap-2 w-full py-2 text-xs uppercase tracking-[0.16em] text-[#282521]/80 hover:text-[#AD9065]"
              >
                View Full Details <ArrowRight className="w-3.5 h-3.5" />
              </Link>
            </div>
          </div>
        </motion.div>
      </motion.div>
    </AnimatePresence>
  );
}
