import { useState, useMemo, useEffect } from 'react';
import { useParams, useSearchParams, Link } from 'react-router-dom';
import { SlidersHorizontal, X, Search } from 'lucide-react';
import { AnimatePresence, motion } from 'framer-motion';
import { cachedApiRequest, getCachedData } from '../services/api';
import { useStore } from '../context/StoreContext';
import ProductCard, { ProductCardSkeleton } from '../components/product/ProductCard';
import { usePageMeta } from '../hooks/usePageMeta';

export default function CollectionPage() {
  const { category = 'all' } = useParams();
  const [searchParams, setSearchParams] = useSearchParams();
  const { findLiveCategory, liveCategoryList } = useStore();

  const liveCat = findLiveCategory(category);
  const categoryObj = useMemo(() => {
    if (!liveCat) return null;
    const childSubs = liveCategoryList
      .filter((c) => c.parentCategory === liveCat._id)
      .map((c) => ({ id: c.slug, name: c.name }));
    return {
      id: liveCat._id,
      slug: liveCat.slug,
      name: liveCat.name,
      description: liveCat.description || '',
      subcategories: childSubs,
    };
  }, [liveCat, liveCategoryList]);

  const initialSub = searchParams.get('subcategory') || '';
  const initialQuery = searchParams.get('q') || '';

  const [selectedSubcategory, setSelectedSubcategory] = useState(initialSub);
  const [searchTerm, setSearchTerm] = useState(initialQuery);
  const [selectedColor, setSelectedColor] = useState('');
  const [selectedMaterial, setSelectedMaterial] = useState('');
  const [maxPrice, setMaxPrice] = useState(50000);
  const [inStockOnly, setInStockOnly] = useState(false);
  const [sortBy, setSortBy] = useState('featured');
  const [mobileFiltersOpen, setMobileFiltersOpen] = useState(false);
  const productsEndpoint = useMemo(() => {
    const params = new URLSearchParams();
    if (category && category !== 'all') params.set('category', category);
    if (selectedSubcategory) params.set('subcategory', selectedSubcategory);
    if (searchTerm.trim()) params.set('q', searchTerm.trim());
    if (selectedColor) params.set('color', selectedColor);
    if (selectedMaterial) params.set('material', selectedMaterial);
    if (maxPrice < 50000) params.set('maxPrice', String(maxPrice));
    if (inStockOnly) params.set('inStock', 'true');
    if (sortBy) params.set('sort', sortBy);
    return `/products?${params.toString()}`;
  }, [category, selectedSubcategory, searchTerm, selectedColor, selectedMaterial, maxPrice, inStockOnly, sortBy]);

  const [apiProducts, setApiProducts] = useState(() => getCachedData(productsEndpoint)?.products ?? null);
  const [loading, setLoading] = useState(() => !getCachedData(productsEndpoint));

  useEffect(() => {
    setSelectedSubcategory(searchParams.get('subcategory') || '');
    setSearchTerm(searchParams.get('q') || '');
  }, [category, searchParams]);

  useEffect(() => {
    let active = true;
    const cached = getCachedData(productsEndpoint);
    if (cached?.products) {
      setApiProducts(cached.products);
      setLoading(false);
      return () => {
        active = false;
      };
    }

    setLoading(true);
    cachedApiRequest(productsEndpoint)
      .then((d) => {
        if (active && d?.products) setApiProducts(d.products);
      })
      .catch(() => {
        if (active) setApiProducts(null);
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [productsEndpoint]);

  const selectedSubName = useMemo(() => {
    if (!selectedSubcategory) return '';
    return (
      categoryObj?.subcategories?.find((s) => s.id === selectedSubcategory)?.name ||
      selectedSubcategory
    );
  }, [categoryObj, selectedSubcategory]);

  const pageTitle = categoryObj
    ? selectedSubcategory
      ? `${selectedSubName} — ${categoryObj.name}`
      : categoryObj.name
    : 'All Collections';

  usePageMeta(
    pageTitle,
    categoryObj?.description || 'Browse our complete library of luxury fabrics, laces, linings, and tailoring accessories.'
  );

  const baseProducts = useMemo(() => apiProducts || [], [apiProducts]);

  const availableColors = useMemo(() => {
    const map = new Map();
    baseProducts.forEach((p) =>
      p.colors?.forEach((c) => {
        if (!map.has(c.name)) map.set(c.name, c.hex);
      })
    );
    return Array.from(map.entries()).map(([name, hex]) => ({ name, hex }));
  }, [baseProducts]);

  const availableMaterials = useMemo(() => {
    const set = new Set();
    baseProducts.forEach((p) => {
      if (p.material) {
        const shortMat = p.material.split('(')[0].trim();
        set.add(shortMat);
      }
    });
    return Array.from(set);
  }, [baseProducts]);

  const filteredProducts = baseProducts;

  const clearAllFilters = () => {
    setSelectedSubcategory('');
    setSearchTerm('');
    setSelectedColor('');
    setSelectedMaterial('');
    setMaxPrice(50000);
    setInStockOnly(false);
    setSearchParams({});
  };

  const handleSubcategorySelect = (subId) => {
    const next = selectedSubcategory === subId ? '' : subId;
    setSelectedSubcategory(next);
    if (next) setSearchParams({ subcategory: next });
    else setSearchParams({});
  };

  const FilterPanel = () => (
    <div className="space-y-8">
      {/* Subcategories */}
      {categoryObj?.subcategories && (
        <div>
          <h3 className="text-[11px] uppercase tracking-[0.2em] text-[#AD9065] font-medium mb-3.5">
            Subcategories
          </h3>
          <div className="flex flex-col gap-2">
            {categoryObj.subcategories.map((sub) => (
              <button
                key={sub.id}
                type="button"
                onClick={() => handleSubcategorySelect(sub.id)}
                className={`text-left text-sm py-1 transition-colors ${
                  selectedSubcategory === sub.id
                    ? 'text-[#AD9065] font-medium'
                    : 'text-[#282521]/75 hover:text-[#282521]'
                }`}
              >
                {sub.name}
              </button>
            ))}
          </div>
        </div>
      )}

      {/* Color Filter */}
      {availableColors.length > 0 && (
        <div className="border-t border-[#282521]/10 pt-6">
          <h3 className="text-[11px] uppercase tracking-[0.2em] text-[#AD9065] font-medium mb-3.5">
            Shade
          </h3>
          <div className="flex flex-wrap gap-2.5">
            {availableColors.map((c) => (
              <button
                key={c.name}
                type="button"
                onClick={() => setSelectedColor(selectedColor === c.name ? '' : c.name)}
                title={c.name}
                className={`flex items-center gap-2 px-2.5 py-1.5 border text-xs transition-colors ${
                  selectedColor === c.name
                    ? 'border-[#282521] bg-[#E4D7C5]/40'
                    : 'border-[#282521]/15 hover:border-[#282521]/40'
                }`}
              >
                <span
                  className="w-3 h-3 rounded-full border border-[#282521]/20"
                  style={{ backgroundColor: c.hex }}
                />
                <span>{c.name}</span>
              </button>
            ))}
          </div>
        </div>
      )}

      {/* Material Filter */}
      {availableMaterials.length > 0 && (
        <div className="border-t border-[#282521]/10 pt-6">
          <h3 className="text-[11px] uppercase tracking-[0.2em] text-[#AD9065] font-medium mb-3.5">
            Material
          </h3>
          <div className="flex flex-col gap-2">
            {availableMaterials.map((mat) => (
              <button
                key={mat}
                type="button"
                onClick={() => setSelectedMaterial(selectedMaterial === mat ? '' : mat)}
                className={`text-left text-xs py-1 transition-colors ${
                  selectedMaterial === mat
                    ? 'text-[#AD9065] font-medium'
                    : 'text-[#282521]/75 hover:text-[#282521]'
                }`}
              >
                {mat}
              </button>
            ))}
          </div>
        </div>
      )}

      {/* Price Range */}
      <div className="border-t border-[#282521]/10 pt-6">
        <div className="flex items-center justify-between mb-3">
          <h3 className="text-[11px] uppercase tracking-[0.2em] text-[#AD9065] font-medium">
            Max Price
          </h3>
          <span className="text-xs text-[#282521]">
            {maxPrice >= 50000 ? 'Any' : `₹${maxPrice.toLocaleString('en-IN')}`}
          </span>
        </div>
        <input
          type="range"
          min={300}
          max={50000}
          step={100}
          value={maxPrice}
          onChange={(e) => setMaxPrice(Number(e.target.value))}
          className="w-full accent-[#AD9065] cursor-pointer"
        />
      </div>

      {/* Availability */}
      <div className="border-t border-[#282521]/10 pt-6">
        <label className="flex items-center gap-3 cursor-pointer text-sm text-[#282521]">
          <input
            type="checkbox"
            checked={inStockOnly}
            onChange={(e) => setInStockOnly(e.target.checked)}
            className="w-4 h-4 accent-[#282521]"
          />
          <span>In Stock Only</span>
        </label>
      </div>

      <button
        type="button"
        onClick={clearAllFilters}
        className="text-xs uppercase tracking-[0.16em] text-[#282521]/70 hover:text-[#AD9065] border-b border-[#282521]/30 pb-0.5"
      >
        Reset All Filters
      </button>
    </div>
  );

  return (
    <main className="max-w-[1440px] mx-auto px-3 sm:px-6 lg:px-10 pt-5 pb-12 sm:pt-6 lg:pt-7">
      {/* Breadcrumb & Header */}
      <div className="mb-5 lg:mb-6 border-b border-[#282521]/10 pb-4">
        <nav aria-label="Breadcrumb" className="text-[11px] uppercase tracking-[0.18em] text-[#282521]/55 mb-2 flex items-center gap-2">
          <Link to="/" className="hover:text-[#AD9065]">
            Home
          </Link>
          <span>/</span>
          <span className="text-[#282521]">{categoryObj ? categoryObj.name : 'All Collections'}</span>
          {selectedSubcategory && (
            <>
              <span>/</span>
              <span className="text-[#AD9065]">{selectedSubName}</span>
            </>
          )}
        </nav>

        <div className="flex flex-col md:flex-row md:items-end justify-between gap-3">
          <div className="max-w-2xl">
            <h1 className="font-serif text-3xl sm:text-4xl text-[#282521] font-normal mb-1.5">
              {selectedSubcategory
                ? selectedSubName
                : categoryObj
                ? categoryObj.name
                : 'All Collections'}
            </h1>
            <p className="text-xs sm:text-sm text-[#282521]/75 leading-relaxed">
              {categoryObj?.description ||
                'Explore our complete curated library of fine fabrics, laces, linings, and tailoring accessories.'}
            </p>
          </div>
          <p className="text-xs uppercase tracking-[0.18em] text-[#282521]/60 shrink-0">
            {filteredProducts.length} {filteredProducts.length === 1 ? 'Item' : 'Items'}
          </p>
        </div>
      </div>

      {/* Toolbar: Search, Mobile Filter Trigger, Sort */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 mb-5">
        <div className="relative flex-1 max-w-sm">
          <Search className="w-4 h-4 text-[#282521]/45 absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            placeholder="Filter within collection..."
            className="w-full pl-9 pr-4 py-2.5 bg-transparent border border-[#282521]/20 text-sm text-[#282521] placeholder:text-[#282521]/45 focus:outline-none focus:border-[#AD9065]"
          />
        </div>

        <div className="flex items-center justify-between sm:justify-end gap-2.5 min-w-0">
          <button
            type="button"
            onClick={() => setMobileFiltersOpen(true)}
            className="lg:hidden inline-flex items-center gap-2 px-3.5 py-2.5 min-h-[44px] border border-[#282521]/25 text-xs uppercase tracking-[0.16em] text-[#282521] shrink-0"
          >
            <SlidersHorizontal className="w-3.5 h-3.5" /> Filters
          </button>

          <select
            value={sortBy}
            onChange={(e) => setSortBy(e.target.value)}
            aria-label="Sort products"
            className="min-w-0 max-w-full px-3 sm:px-4 py-2.5 min-h-[44px] bg-[#F8F5EF] border border-[#282521]/20 text-xs uppercase tracking-[0.12em] text-[#282521] focus:outline-none focus:border-[#AD9065]"
          >
            <option value="featured">Sort: Featured</option>
            <option value="price-asc">Price: Low to High</option>
            <option value="price-desc">Price: High to Low</option>
            <option value="name-asc">Alphabetical: A–Z</option>
          </select>
        </div>
      </div>

      {/* Main Layout: Sidebar Filters + Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-10">
        <aside className="hidden lg:block lg:col-span-3 pr-4">
          <FilterPanel />
        </aside>

        <div className="lg:col-span-9">
          {loading && !apiProducts && filteredProducts.length === 0 ? (
            <div className="grid grid-cols-2 md:grid-cols-3 xl:grid-cols-4 gap-3 sm:gap-5 lg:gap-6">
              {Array.from({ length: 8 }).map((_, i) => (
                <ProductCardSkeleton key={i} />
              ))}
            </div>
          ) : filteredProducts.length === 0 ? (
            <div className="py-20 text-center border border-[#282521]/10 bg-[#E4D7C5]/20 px-6">
              <p className="font-serif text-2xl text-[#282521] mb-2">No matching items found</p>
              <p className="text-sm text-[#282521]/70 mb-6">
                Try adjusting your active filters or search query.
              </p>
              <button
                type="button"
                onClick={clearAllFilters}
                className="px-6 py-3 bg-[#292622] text-[#FCFAF7] text-xs uppercase tracking-[0.18em] hover:bg-[#651728] transition-colors"
              >
                Clear All Filters
              </button>
            </div>
          ) : (
            <div className="grid grid-cols-2 md:grid-cols-3 xl:grid-cols-4 gap-3 sm:gap-5 lg:gap-6">
              {filteredProducts.map((product) => (
                <ProductCard key={product._id || product.id} product={product} />
              ))}
            </div>
          )}
        </div>
      </div>

      {/* Mobile Filter Bottom Sheet */}
      <AnimatePresence>
        {mobileFiltersOpen && (
          <>
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => setMobileFiltersOpen(false)}
              className="fixed inset-0 bg-[#282521]/45 z-50 lg:hidden"
            />
            <motion.div
              initial={{ y: '100%' }}
              animate={{ y: 0 }}
              exit={{ y: '100%' }}
              transition={{ duration: 0.3, ease: [0.22, 1, 0.36, 1] }}
              className="fixed bottom-0 left-0 right-0 max-h-[82vh] bg-[#F8F5EF] z-50 lg:hidden flex flex-col border-t border-[#282521]/15"
            >
              <div className="flex items-center justify-between px-5 py-4 border-b border-[#282521]/10">
                <span className="font-serif text-xl text-[#282521]">Filter Selection</span>
                <button
                  type="button"
                  onClick={() => setMobileFiltersOpen(false)}
                  aria-label="Close filters"
                  className="p-2 -mr-2 text-[#282521]"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>
              <div className="flex-1 overflow-y-auto px-5 py-6">
                <FilterPanel />
              </div>
              <div className="p-4 border-t border-[#282521]/10 bg-[#E4D7C5]/25">
                <button
                  type="button"
                  onClick={() => setMobileFiltersOpen(false)}
                  className="w-full py-3.5 bg-[#282521] text-[#F8F5EF] text-xs uppercase tracking-[0.2em]"
                >
                  Show {filteredProducts.length} Results
                </button>
              </div>
            </motion.div>
          </>
        )}
      </AnimatePresence>
    </main>
  );
}
