import { Link, useNavigate } from 'react-router-dom';
import { X, Minus, Plus, Trash2, MessageCircle } from 'lucide-react';
import { AnimatePresence, motion } from 'framer-motion';
import { useStore } from '../../context/StoreContext';
import { siteConfig } from '../../data/siteConfig';
import { buildPaymentWhatsAppLines, getWhatsAppNumber } from '../../utils/whatsappPayment';

export default function BagDrawer() {
  const navigate = useNavigate();
  const {
    user,
    bag,
    bagSubtotal,
    isBagOpen,
    setIsBagOpen,
    updateBagQuantity,
    removeFromBag,
    formatPrice,
    getUnitLabel,
    liveSettings,
  } = useStore();

  const buildWhatsAppOrderUrl = () => {
    const lines = bag.map(
      (item, idx) =>
        `${idx + 1}. ${item.product.name} (${item.color.name}) — ${item.quantity} ${getUnitLabel(
          item.product.sellingUnit,
          item.quantity
        )} = ${formatPrice(item.product.price * item.quantity)}`
    );
    const paymentLines = buildPaymentWhatsAppLines(liveSettings, bagSubtotal, siteConfig.brandName);
    const message = [
      `Hello ${siteConfig.brandName},`,
      '',
      'I would like to enquire / place an order for:',
      ...lines,
      '',
      `Estimated Subtotal: ${formatPrice(bagSubtotal)}`,
      ...paymentLines,
    ].join('\n');
    const waNumber = getWhatsAppNumber(liveSettings, siteConfig.whatsapp.number);
    return `https://wa.me/${waNumber}?text=${encodeURIComponent(message)}`;
  };

  return (
    <AnimatePresence>
      {isBagOpen && (
        <>
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={() => setIsBagOpen(false)}
            className="fixed inset-0 bg-[#282521]/45 backdrop-blur-[2px] z-50"
          />
          <motion.aside
            initial={{ x: '100%' }}
            animate={{ x: 0 }}
            exit={{ x: '100%' }}
            transition={{ duration: 0.3, ease: [0.22, 1, 0.36, 1] }}
            className="fixed top-0 right-0 bottom-0 w-full max-w-[420px] bg-[#F8F5EF] z-50 flex flex-col border-l border-[#282521]/10"
          >
            <div className="flex items-center justify-between px-6 py-5 border-b border-[#282521]/10">
              <h2 className="font-serif text-2xl text-[#282521]">Shopping Bag</h2>
              <button
                type="button"
                onClick={() => setIsBagOpen(false)}
                aria-label="Close shopping bag"
                className="p-2 -mr-2 text-[#282521] hover:text-[#AD9065] transition-colors"
              >
                <X className="w-5 h-5 stroke-[1.5]" />
              </button>
            </div>

            {bag.length === 0 ? (
              <div className="flex-1 flex flex-col items-center justify-center px-8 text-center space-y-4">
                <p className="font-serif text-2xl text-[#282521]">Your bag is empty</p>
                <p className="text-xs sm:text-sm text-[#282521]/70 leading-relaxed">
                  Explore our curated fabrics, delicate laces, linings, and tailoring finishes.
                </p>
                <Link
                  to="/collections/fabrics"
                  onClick={() => setIsBagOpen(false)}
                  className="px-6 py-3 bg-[#292622] text-[#FCFAF7] text-xs uppercase tracking-[0.18em] hover:bg-[#651728] transition-colors"
                >
                  Explore Collections
                </Link>
              </div>
            ) : (
              <>
                <div className="flex-1 overflow-y-auto overscroll-contain px-5 sm:px-6 py-5 divide-y divide-[#282521]/10">
                  {bag.map((item) => {
                    const step = item.product.qtyStep || 1;
                    const min = item.product.minOrderQty || 1;
                    return (
                      <div
                        key={`${item.product.id}-${item.color.name}`}
                        className="py-5 first:pt-0 flex gap-4"
                      >
                        <Link
                          to={`/products/${item.product.slug}`}
                          onClick={() => setIsBagOpen(false)}
                          className="w-20 aspect-[3/4] bg-[#E4D7C5]/40 overflow-hidden shrink-0"
                        >
                          <img
                            src={
                              typeof item.product.images?.[0] === 'string'
                                ? item.product.images[0]
                                : item.product.images?.[0]?.url || '/images/cat-fabrics.jpg'
                            }
                            alt={item.product.name}
                            className="w-full h-full object-cover"
                          />
                        </Link>
                        <div className="flex-1 flex flex-col justify-between">
                          <div>
                            <div className="flex items-start justify-between gap-2">
                              <Link
                                to={`/products/${item.product.slug}`}
                                onClick={() => setIsBagOpen(false)}
                                className="font-serif text-lg leading-snug text-[#282521] hover:text-[#AD9065]"
                              >
                                {item.product.name}
                              </Link>
                              <button
                                type="button"
                                onClick={() => removeFromBag(item.product.id, item.color.name)}
                                aria-label="Remove item"
                                className="text-[#282521]/45 hover:text-[#282521] p-1"
                              >
                                <Trash2 className="w-4 h-4 stroke-[1.5]" />
                              </button>
                            </div>
                            <p className="text-xs text-[#282521]/65 mt-0.5">
                              {item.color.name} · {formatPrice(item.product.price)} /{' '}
                              {item.product.sellingUnit}
                            </p>
                          </div>

                          <div className="flex items-center justify-between pt-3">
                            <div className="inline-flex items-center border border-[#282521]/20">
                              <button
                                type="button"
                                onClick={() =>
                                  updateBagQuantity(
                                    item.product.id,
                                    item.color.name,
                                    Math.max(min, item.quantity - step)
                                  )
                                }
                                aria-label="Decrease quantity"
                                className="px-2.5 py-1.5 text-[#282521] hover:bg-[#E4D7C5]/40"
                              >
                                <Minus className="w-3 h-3" />
                              </button>
                              <span className="px-3 text-xs font-medium text-[#282521]">
                                {item.quantity} {getUnitLabel(item.product.sellingUnit, item.quantity)}
                              </span>
                              <button
                                type="button"
                                onClick={() =>
                                  updateBagQuantity(
                                    item.product.id,
                                    item.color.name,
                                    item.quantity + step
                                  )
                                }
                                aria-label="Increase quantity"
                                className="px-2.5 py-1.5 text-[#282521] hover:bg-[#E4D7C5]/40"
                              >
                                <Plus className="w-3 h-3" />
                              </button>
                            </div>
                            <span className="text-sm font-medium text-[#282521]">
                              {formatPrice(item.product.price * item.quantity)}
                            </span>
                          </div>
                        </div>
                      </div>
                    );
                  })}
                </div>

                <div className="p-5 sm:p-6 pb-[max(1.25rem,env(safe-area-inset-bottom))] border-t border-[#282521]/10 bg-[#E4D7C5]/25 space-y-4">
                  <div className="flex items-center justify-between">
                    <span className="text-xs uppercase tracking-[0.18em] text-[#282521]/75">
                      Estimated Subtotal
                    </span>
                    <span className="font-serif text-2xl text-[#282521]">
                      {formatPrice(bagSubtotal)}
                    </span>
                  </div>
                  <p className="text-[11px] text-[#282521]/65">
                    Shipping and studio swatch requests are confirmed upon order review.
                  </p>
                  <div className="space-y-2.5">
                    <button
                      type="button"
                      onClick={() => {
                        setIsBagOpen(false);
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
                      className="w-full py-3.5 min-h-[44px] bg-[#292622] text-[#FCFAF7] text-xs uppercase tracking-[0.2em] flex items-center justify-center hover:bg-[#651728] active:scale-[0.98] transition-all"
                    >
                      Proceed to Checkout
                    </button>
                    <a
                      href={buildWhatsAppOrderUrl()}
                      target="_blank"
                      rel="noreferrer"
                      onClick={(e) => {
                        if (!user) {
                          e.preventDefault();
                          setIsBagOpen(false);
                          navigate('/login?redirect=%2Fcheckout&reason=checkout', {
                            state: {
                              from: '/checkout',
                              message: 'Please log in to continue with your purchase.',
                            },
                          });
                        }
                      }}
                      className="w-full py-3 min-h-[44px] border border-[#282521]/30 text-[#282521] text-xs uppercase tracking-[0.18em] flex items-center justify-center gap-2 hover:border-[#282521] active:scale-[0.98] transition-all"
                    >
                      <MessageCircle className="w-4 h-4 stroke-[1.5]" />
                      Enquire via WhatsApp
                    </a>
                  </div>
                </div>
              </>
            )}
          </motion.aside>
        </>
      )}
    </AnimatePresence>
  );
}
