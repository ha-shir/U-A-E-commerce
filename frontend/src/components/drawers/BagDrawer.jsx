import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { X, Minus, Plus, Trash2, MessageCircle, Share2, Check, Copy } from 'lucide-react';
import { AnimatePresence, motion } from 'framer-motion';
import { useStore } from '../../context/StoreContext';
import { siteConfig } from '../../data/siteConfig';
import { buildProductPreviewWhatsAppMessage, getProductShareUrl, getWhatsAppNumber } from '../../utils/whatsappPayment';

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
  const [openShareKey, setOpenShareKey] = useState(null);
  const [copiedKey, setCopiedKey] = useState(null);

  const getItemShareData = (item) => {
    const colorName = item.color?.name || 'Standard';
    const shareUrl = getProductShareUrl(item.product, colorName);
    const shareTitle = `${item.product.name} (${colorName}) — ${formatPrice(item.product.price)} / ${
      item.product.sellingUnit || 'meter'
    }`;
    const shareText = `Check out ${item.product.name} (${colorName}) — ${formatPrice(
      item.product.price
    )} / ${item.product.sellingUnit || 'meter'} at U & A Creations:\n${shareUrl}`;
    return { shareUrl, shareTitle, shareText };
  };

  const handleShareClick = async (item, itemKey) => {
    const { shareUrl, shareTitle, shareText } = getItemShareData(item);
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
    setOpenShareKey((prev) => (prev === itemKey ? null : itemKey));
  };

  const buildItemWhatsAppUrl = (item) => {
    const waNumber = getWhatsAppNumber(liveSettings, siteConfig.whatsapp.number);
    const message = buildProductPreviewWhatsAppMessage({
      product: item.product,
      quantity: item.quantity,
      unitLabel: getUnitLabel(item.product.sellingUnit, item.quantity),
      unitPriceFormatted: formatPrice(item.product.price),
      lineTotalFormatted: formatPrice(item.product.price * item.quantity),
      colorName: item.color?.name || 'Standard',
      colorHex: item.color?.hex || item.product?.colorHex || '',
    });
    return `https://wa.me/${waNumber}?text=${encodeURIComponent(message)}`;
  };

  const buildWhatsAppOrderUrl = () => {
    if (bag.length === 0) return '#';
    if (bag.length === 1) return buildItemWhatsAppUrl(bag[0]);

    const waNumber = getWhatsAppNumber(liveSettings, siteConfig.whatsapp.number);
    const itemBlocks = bag.map((item, idx) => {
      const unitLabel = getUnitLabel(item.product.sellingUnit, item.quantity);
      const lineTotal = item.product.price * item.quantity;
      const colorName = item.color?.name || 'Standard';
      const colorHex = item.color?.hex || item.product?.colorHex || '';
      const colorDisplay = colorHex ? `${colorName} (${colorHex})` : colorName;
      const shareUrl = getProductShareUrl(item.product, colorName);

      return [
        `${idx + 1}. ${item.product.name}`,
        ...(item.product.sku ? [`• Product Code (SKU): ${item.product.sku}`] : []),
        `• Color: ${colorDisplay}`,
        ...(item.product.material ? [`• Material: ${item.product.material}`] : []),
        `• Quantity: ${item.quantity} ${unitLabel}`,
        `• Price: ${formatPrice(item.product.price)} / ${item.product.sellingUnit || 'meter'}`,
        `• Total: ${formatPrice(lineTotal)}`,
        ...(shareUrl ? [`• Product Link: ${shareUrl}`] : []),
      ].join('\n');
    });

    const message = [
      `Hi U & A Creations, I'm interested in these ${bag.length} products:`,
      '',
      itemBlocks.join('\n\n'),
      '',
      `Estimated Subtotal: ${formatPrice(bagSubtotal)}`,
      '',
      'Please share more details.',
    ].join('\n');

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
            className="fixed top-0 right-0 bottom-0 h-[100dvh] max-h-[100dvh] w-full max-w-[420px] bg-[#F8F5EF] z-50 flex flex-col overflow-hidden border-l border-[#282521]/10"
          >
            <div className="shrink-0 flex items-center justify-between px-6 py-5 border-b border-[#282521]/10">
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
                <div
                  data-lenis-prevent
                  style={{ WebkitOverflowScrolling: 'touch', touchAction: 'pan-y' }}
                  className="flex-1 min-h-0 overflow-y-auto overscroll-contain px-5 sm:px-6 py-5 divide-y divide-[#282521]/10"
                >
                  {bag.map((item) => {
                    const step = item.product.qtyStep || 1;
                    const min = item.product.minOrderQty || 1;
                    const matchedVariant = (item.product.colorVariants || []).find(
                      (cv) =>
                        (cv.name || '').trim().toLowerCase() ===
                        (item.color?.name || '').trim().toLowerCase()
                    );
                    const colorImgRaw =
                      item.color?.images?.[0] ||
                      matchedVariant?.images?.[0] ||
                      item.product.images?.[0];
                    const thumbUrl =
                      (typeof colorImgRaw === 'string' ? colorImgRaw : colorImgRaw?.url) ||
                      '/images/cat-fabrics.jpg';
                    const itemUrl = item.color?.name
                      ? `/product/${item.product.slug}?color=${encodeURIComponent(item.color.name)}`
                      : `/product/${item.product.slug}`;
                    const itemKey = `${item.product.id}-${item.color.name}`;
                    const { shareUrl, shareTitle, shareText } = getItemShareData(item);
                    const isShareOpen = openShareKey === itemKey;
                    return (
                      <div
                        key={itemKey}
                        className="py-5 first:pt-0 flex gap-4 relative"
                      >
                        <Link
                          to={itemUrl}
                          onClick={() => setIsBagOpen(false)}
                          className="w-20 aspect-[3/4] bg-[#E4D7C5]/40 overflow-hidden shrink-0"
                        >
                          <img
                            src={thumbUrl}
                            alt={`${item.product.name}${item.color?.name ? ` - ${item.color.name}` : ''}`}
                            className="w-full h-full object-cover"
                          />
                        </Link>
                        <div className="flex-1 flex flex-col justify-between">
                          <div>
                            <div className="flex items-start justify-between gap-2">
                              <Link
                                to={itemUrl}
                                onClick={() => setIsBagOpen(false)}
                                className="font-serif text-lg leading-snug text-[#282521] hover:text-[#AD9065]"
                              >
                                {item.product.name}
                              </Link>
                              <div className="flex items-center gap-0.5 shrink-0 relative">
                                <button
                                  type="button"
                                  onClick={() => handleShareClick(item, itemKey)}
                                  title="Share product with friends"
                                  aria-label={`Share ${item.product.name}`}
                                  className="text-[#282521]/55 hover:text-[#651728] p-1 transition-colors cursor-pointer"
                                >
                                  <Share2 className="w-4 h-4 stroke-[1.5]" />
                                </button>
                                <button
                                  type="button"
                                  onClick={() => removeFromBag(item.product.id, item.color.name)}
                                  aria-label="Remove item"
                                  className="text-[#282521]/45 hover:text-[#282521] p-1"
                                >
                                  <Trash2 className="w-4 h-4 stroke-[1.5]" />
                                </button>

                                {isShareOpen && (
                                  <div className="absolute right-0 top-7 z-20 w-44 bg-[#FCFAF7] border border-[#282521]/18 shadow-[0_10px_28px_rgba(40,37,33,0.14)] p-1.5 text-[11px]">
                                    <a
                                      href={`https://wa.me/?text=${encodeURIComponent(shareText)}`}
                                      target="_blank"
                                      rel="noopener noreferrer"
                                      onClick={() => setOpenShareKey(null)}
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
                                      onClick={() => setOpenShareKey(null)}
                                      className="flex items-center gap-2 px-2.5 py-2 text-[#282521] hover:bg-[#F5EFE6] transition-colors"
                                    >
                                      <Share2 className="w-3.5 h-3.5 text-sky-700" />
                                      <span>Share on Telegram</span>
                                    </a>
                                    <button
                                      type="button"
                                      onClick={() => {
                                        navigator.clipboard?.writeText(shareUrl).catch(() => {});
                                        setCopiedKey(itemKey);
                                        setTimeout(() => {
                                          setCopiedKey(null);
                                          setOpenShareKey(null);
                                        }, 1100);
                                      }}
                                      className="w-full flex items-center gap-2 px-2.5 py-2 text-left text-[#282521] hover:bg-[#F5EFE6] transition-colors cursor-pointer"
                                    >
                                      {copiedKey === itemKey ? (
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
