import { Link } from 'react-router-dom';
import { X, Trash2, ShoppingBag } from 'lucide-react';
import { AnimatePresence, motion } from 'framer-motion';
import { useStore } from '../../context/StoreContext';

export default function WishlistDrawer() {
  const {
    wishlist,
    isWishlistOpen,
    setIsWishlistOpen,
    toggleWishlist,
    addToBag,
    formatPrice,
  } = useStore();

  return (
    <AnimatePresence>
      {isWishlistOpen && (
        <>
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={() => setIsWishlistOpen(false)}
            className="fixed inset-0 bg-[#282521]/45 backdrop-blur-[2px] z-50"
          />
          <motion.aside
            initial={{ x: '100%' }}
            animate={{ x: 0 }}
            exit={{ x: '100%' }}
            transition={{ duration: 0.3, ease: [0.22, 1, 0.36, 1] }}
            className="fixed top-0 right-0 bottom-0 w-full max-w-[400px] bg-[#F8F5EF] z-50 flex flex-col border-l border-[#282521]/10"
          >
            <div className="flex items-center justify-between px-6 py-5 border-b border-[#282521]/10">
              <h2 className="font-serif text-2xl text-[#282521]">Saved Wishlist</h2>
              <button
                type="button"
                onClick={() => setIsWishlistOpen(false)}
                aria-label="Close wishlist"
                className="p-2 -mr-2 text-[#282521] hover:text-[#AD9065] transition-colors"
              >
                <X className="w-5 h-5 stroke-[1.5]" />
              </button>
            </div>

            {wishlist.length === 0 ? (
              <div className="flex-1 flex flex-col items-center justify-center px-8 text-center space-y-4">
                <p className="font-serif text-2xl text-[#282521]">No saved items yet</p>
                <p className="text-xs sm:text-sm text-[#282521]/70">
                  Save fabrics, laces, and notions while curating your next project.
                </p>
              </div>
            ) : (
              <div className="flex-1 overflow-y-auto px-6 py-5 divide-y divide-[#282521]/10">
                {wishlist.map((product) => (
                  <div key={product.id} className="py-5 first:pt-0 flex gap-4">
                    <Link
                      to={`/products/${product.slug}`}
                      onClick={() => setIsWishlistOpen(false)}
                      className="w-20 aspect-[3/4] bg-[#E4D7C5]/40 overflow-hidden shrink-0"
                    >
                      <img
                        src={
                          typeof product.images?.[0] === 'string'
                            ? product.images[0]
                            : product.images?.[0]?.url || '/images/cat-fabrics.jpg'
                        }
                        alt={product.name}
                        className="w-full h-full object-cover"
                      />
                    </Link>
                    <div className="flex-1 flex flex-col justify-between">
                      <div>
                        <div className="flex items-start justify-between gap-2">
                          <Link
                            to={`/products/${product.slug}`}
                            onClick={() => setIsWishlistOpen(false)}
                            className="font-serif text-lg leading-snug text-[#282521] hover:text-[#AD9065]"
                          >
                            {product.name}
                          </Link>
                          <button
                            type="button"
                            onClick={() => toggleWishlist(product)}
                            aria-label="Remove from wishlist"
                            className="text-[#282521]/45 hover:text-[#282521] p-1"
                          >
                            <Trash2 className="w-4 h-4 stroke-[1.5]" />
                          </button>
                        </div>
                        <p className="text-xs text-[#282521]/70 mt-1">
                          {formatPrice(product.price)} / {product.sellingUnit}
                        </p>
                      </div>
                      <button
                        type="button"
                        disabled={!product.inStock}
                        onClick={() => {
                          addToBag(product, product.minOrderQty || 1, product.colors?.[0]);
                          setIsWishlistOpen(false);
                        }}
                        className="mt-3 inline-flex items-center justify-center gap-1.5 px-4 py-2 border border-[#292622]/25 text-[11px] uppercase tracking-[0.16em] text-[#292622] hover:bg-[#651728] hover:border-[#651728] hover:text-[#FCFAF7] disabled:opacity-40 transition-colors self-start"
                      >
                        <ShoppingBag className="w-3.5 h-3.5 stroke-[1.5]" />
                        {product.inStock ? 'Add to Bag' : 'Out of Stock'}
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </motion.aside>
        </>
      )}
    </AnimatePresence>
  );
}
