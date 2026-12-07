import { useState, useEffect, useRef } from 'react';
import { Link } from 'react-router-dom';
import { Search, X, ArrowRight } from 'lucide-react';
import { AnimatePresence, motion } from 'framer-motion';
import { useStore } from '../../context/StoreContext';
import { apiRequest } from '../../services/api';
import ProductCard from '../product/ProductCard';

export default function SearchOverlay() {
  const { isSearchOpen, setIsSearchOpen, liveCategories } = useStore();
  const [query, setQuery] = useState('');
  const [results, setResults] = useState([]);
  const inputRef = useRef(null);

  useEffect(() => {
    if (isSearchOpen) {
      setTimeout(() => inputRef.current?.focus(), 100);
    } else {
      setQuery('');
      setResults([]);
    }
  }, [isSearchOpen]);

  useEffect(() => {
    const trimmed = query.trim();
    if (!trimmed) {
      setResults([]);
      return;
    }

    let active = true;
    const timer = setTimeout(() => {
      apiRequest(`/products?q=${encodeURIComponent(trimmed)}&limit=8`)
        .then((d) => {
          if (active) setResults(d?.products || []);
        })
        .catch(() => {
          if (active) setResults([]);
        });
    }, 300);

    return () => {
      active = false;
      clearTimeout(timer);
    };
  }, [query]);

  return (
    <AnimatePresence>
      {isSearchOpen && (
        <>
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={() => setIsSearchOpen(false)}
            className="fixed inset-0 bg-[#282521]/45 backdrop-blur-[2px] z-50"
          />
          <motion.div
            initial={{ opacity: 0, y: -16 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -16 }}
            transition={{ duration: 0.25 }}
            className="fixed top-0 left-0 right-0 bg-[#F8F5EF] z-50 border-b border-[#282521]/12 max-h-[85vh] overflow-y-auto"
          >
            <div className="max-w-[1280px] mx-auto px-4 sm:px-8 py-8">
              <div className="flex items-center gap-4 border-b border-[#282521]/25 pb-3">
                <Search className="w-5 h-5 text-[#282521]/60 stroke-[1.5]" />
                <input
                  ref={inputRef}
                  type="text"
                  value={query}
                  onChange={(e) => setQuery(e.target.value)}
                  placeholder="Search silk, Chantilly lace, cotton lining, pearls..."
                  className="flex-1 bg-transparent text-base sm:text-lg text-[#282521] placeholder:text-[#282521]/40 focus:outline-none"
                />
                <button
                  type="button"
                  onClick={() => setIsSearchOpen(false)}
                  aria-label="Close search"
                  className="p-1.5 text-[#282521] hover:text-[#AD9065]"
                >
                  <X className="w-5 h-5 stroke-[1.5]" />
                </button>
              </div>

              {!query.trim() ? (
                <div className="pt-6">
                  <p className="text-[11px] uppercase tracking-[0.2em] text-[#AD9065] mb-3">
                    Popular Departments
                  </p>
                  <div className="flex flex-wrap gap-3">
                    {(liveCategories || []).map((c) => (
                      <Link
                        key={c.slug}
                        to={`/collections/${c.slug}`}
                        onClick={() => setIsSearchOpen(false)}
                        className="px-4 py-2 border border-[#282521]/15 text-xs uppercase tracking-[0.14em] text-[#282521] hover:border-[#AD9065] hover:text-[#AD9065] transition-colors"
                      >
                        {c.name}
                      </Link>
                    ))}
                  </div>
                </div>
              ) : (
                <div className="pt-6">
                  <p className="text-xs text-[#282521]/60 mb-4">
                    {results.length} {results.length === 1 ? 'result' : 'results'} for “{query}”
                  </p>
                  {results.length > 0 ? (
                    <div
                      onClick={() => setIsSearchOpen(false)}
                      className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-3 sm:gap-5 lg:gap-6"
                    >
                      {results.slice(0, 8).map((p) => (
                        <ProductCard key={p._id || p.id} product={p} />
                      ))}
                    </div>
                  ) : (
                    <p className="text-sm text-[#282521]/75 py-4">
                      No matching textiles found. Try searching by material (silk, linen, cotton) or category.
                    </p>
                  )}
                  <Link
                    to={`/collections/all?q=${encodeURIComponent(query)}`}
                    onClick={() => setIsSearchOpen(false)}
                    className="inline-flex items-center gap-2 mt-6 text-xs uppercase tracking-[0.18em] text-[#282521] hover:text-[#AD9065] border-b border-[#282521]/30 pb-1"
                  >
                    View all results <ArrowRight className="w-3.5 h-3.5" />
                  </Link>
                </div>
              )}
            </div>
          </motion.div>
        </>
      )}
    </AnimatePresence>
  );
}
