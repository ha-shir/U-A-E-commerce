import { useState, useEffect, useRef, useMemo } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { Search, User, Heart, ShoppingBag, Menu, X, ChevronDown, ArrowRight, LogOut, ShieldCheck } from 'lucide-react';
import { AnimatePresence, motion } from 'framer-motion';
import { siteConfig } from '../data/siteConfig';
import { useStore } from '../context/StoreContext';

const ADMIN_URL = '/admin';

export default function Header() {
  const [scrolled, setScrolled] = useState(false);
  const [activeMegaMenu, setActiveMegaMenu] = useState(null);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [expandedMobileCat, setExpandedMobileCat] = useState(null);
  const [accountMenuOpen, setAccountMenuOpen] = useState(false);
  const accountMenuRef = useRef(null);
  const location = useLocation();
  const navigate = useNavigate();

  const {
    user,
    logoutCustomer,
    bagCount,
    wishlist,
    setIsBagOpen,
    setIsWishlistOpen,
    setIsSearchOpen,
    liveCategories,
    liveCategoryList,
    liveSettings,
  } = useStore();

  const charityTotal = Number(liveSettings?.charityTotal) || 0;

  const isAdmin = Boolean(user && ['staff', 'super_admin'].includes(user.role));
  const firstName = user?.name ? user.name.trim().split(' ')[0] : '';

  useEffect(() => {
    const onDocClick = (e) => {
      if (accountMenuRef.current && !accountMenuRef.current.contains(e.target)) {
        setAccountMenuOpen(false);
      }
    };
    document.addEventListener('mousedown', onDocClick);
    return () => document.removeEventListener('mousedown', onDocClick);
  }, []);

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 24);
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  useEffect(() => {
    setActiveMegaMenu(null);
    setMobileMenuOpen(false);
    setAccountMenuOpen(false);
  }, [location.pathname, location.search]);

  useEffect(() => {
    if (mobileMenuOpen) {
      document.body.style.overflow = 'hidden';
    } else {
      document.body.style.overflow = '';
    }
    return () => {
      document.body.style.overflow = '';
    };
  }, [mobileMenuOpen]);

  const dynamicCategories = useMemo(() => {
    const CORE_ORDER = {
      fabrics: 1,
      fabric: 1,
      lining: 2,
      lace: 3,
      laces: 3,
      accessories: 4,
      accessory: 4,
    };
    const IMAGE_MAP = {
      lace: '/images/cat-laces.jpg',
      laces: '/images/cat-laces.jpg',
      lining: '/images/cat-lining.jpg',
      fabrics: '/images/cat-fabrics.jpg',
      fabric: '/images/cat-fabrics.jpg',
      accessories: '/images/cat-accessories.jpg',
      accessory: '/images/cat-accessories.jpg',
    };
    return (liveCategories || [])
      .filter((cat) => {
        const slugKey = (cat.slug || '').toLowerCase().trim();
        return CORE_ORDER[slugKey] !== undefined;
      })
      .sort((a, b) => {
        const oa = CORE_ORDER[(a.slug || '').toLowerCase().trim()] || 99;
        const ob = CORE_ORDER[(b.slug || '').toLowerCase().trim()] || 99;
        return oa - ob;
      })
      .map((cat) => {
        const subs = (liveCategoryList || [])
          .filter((c) => {
            const parentId =
              typeof c.parentCategory === 'object' && c.parentCategory !== null
                ? c.parentCategory._id
                : c.parentCategory;
            return parentId && String(parentId) === String(cat._id) && c.isActive !== false;
          })
          .map((c) => ({ id: c.slug, name: c.name }));
        const slugKey = (cat.slug || '').toLowerCase().trim();
        return {
          id: cat._id || cat.slug,
          slug: cat.slug,
          name: cat.name,
          description: cat.description || '',
          image: cat.image?.url || IMAGE_MAP[slugKey] || '/images/cat-fabrics.jpg',
          subcategories: subs,
        };
      });
  }, [liveCategories, liveCategoryList]);

  const activeCategoryObj = useMemo(() => {
    if (!activeMegaMenu) return null;
    const found = dynamicCategories.find((c) => c.slug === activeMegaMenu);
    return found && found.subcategories.length > 0 ? found : null;
  }, [activeMegaMenu, dynamicCategories]);

  return (
    <>
      <header
        className="sticky top-0 z-40 w-full"
        onMouseLeave={() => setActiveMegaMenu(null)}
      >
        {/* Top Scrolling New Arrivals & Studio Marquee (Mobile & Desktop) */}
        {siteConfig.announcement.enabled && (
          <div className="bg-[#111111] text-[#FCFAF7] text-[10.5px] sm:text-[11px] tracking-[0.2em] uppercase py-2 overflow-hidden border-b border-[#111111]">
            <div className="block w-full overflow-hidden">
              <div className="animate-marquee flex items-center whitespace-nowrap">
                {[0, 1].map((dup) => (
                  <div key={dup} className="flex items-center gap-8 pr-8">
                    <Link to="/collections/all" className="font-semibold hover:opacity-80">
                      NEW ARRIVALS
                    </Link>
                    <img
                      src="/images/logo-emblem.png"
                      alt=""
                      aria-hidden="true"
                      className="h-4 w-5 object-contain brightness-0 invert opacity-85 shrink-0"
                    />
                    <Link to="/charity" className="font-semibold text-[#E2C693] hover:underline">
                      CHARITY FUND: ₹{charityTotal.toLocaleString('en-IN')}
                    </Link>
                    <img
                      src="/images/logo-emblem.png"
                      alt=""
                      aria-hidden="true"
                      className="h-4 w-5 object-contain brightness-0 invert opacity-85 shrink-0"
                    />
                    <Link to="/contact" className="hover:opacity-80">
                      {siteConfig.announcement.text}
                    </Link>
                    <img
                      src="/images/logo-emblem.png"
                      alt=""
                      aria-hidden="true"
                      className="h-4 w-5 object-contain brightness-0 invert opacity-85 shrink-0"
                    />
                    <Link to="/collections/fabrics" className="hover:opacity-80">
                      FRESH FABRICS, LACES &amp; BESPOKE TRIMS JUST LANDED
                    </Link>
                    <img
                      src="/images/logo-emblem.png"
                      alt=""
                      aria-hidden="true"
                      className="h-4 w-5 object-contain brightness-0 invert opacity-85 shrink-0"
                    />
                    <Link to="/shipping-policy" className="hover:opacity-80">
                      CUSTOM METERAGE &amp; PAN-INDIA DISPATCH
                    </Link>
                    <img
                      src="/images/logo-emblem.png"
                      alt=""
                      aria-hidden="true"
                      className="h-4 w-5 object-contain brightness-0 invert opacity-85 shrink-0"
                    />
                  </div>
                ))}
              </div>
            </div>
          </div>
        )}

        {/* Main Header Bar */}
        <div
          className={`transition-all duration-300 border-b ${scrolled
              ? 'bg-[#FCFAF7]/96 backdrop-blur-md border-[#292622]/12 py-1.5 md:py-2.5 shadow-[0_4px_20px_rgba(41,38,34,0.06)]'
              : 'bg-[#FCFAF7] border-[#E9DFD1] py-1.5 md:py-3 lg:py-3.5'
            }`}
        >
          {/* =================================================================
            MOBILE HEADER (< 768px): Proportional Height, Crisp Visibility
           ================================================================= */}
          <div className="md:hidden w-full px-3 min-[375px]:px-4 h-[56px] min-[375px]:h-[60px] flex items-center justify-between gap-2">
            {/* Left: Visible Burgundy Hamburger + Separator + Brand Logo */}
            <div className="flex items-center gap-2 min-[375px]:gap-2.5 min-w-0">
              <button
                type="button"
                onClick={() => setMobileMenuOpen(true)}
                aria-label="Open navigation menu"
                className="w-9 h-9 rounded-full bg-[#F5EFE6]/85 border border-[#E5D9C8]/80 flex items-center justify-center text-[#651728] active:scale-95 transition-transform shrink-0"
              >
                <Menu className="w-[18px] h-[18px] stroke-[2]" />
              </button>

              <span className="h-5 w-px bg-[#D7C9B8]/80 shrink-0" aria-hidden="true" />

              <Link to="/" className="flex items-center gap-1.5 min-[375px]:gap-2 min-w-0 shrink">
                <img
                  src="/images/logo-emblem.png"
                  alt=""
                  className="h-8 min-[375px]:h-9 w-auto object-contain shrink-0"
                />
                <img
                  src="/images/logo-text.png"
                  alt={`${siteConfig.brandName} ${siteConfig.brandSubtitle}`}
                  className="h-[16px] min-[375px]:h-[19px] max-w-[132px] min-[375px]:max-w-none w-auto object-contain shrink-0"
                />
              </Link>
            </div>

            {/* Right: Soft-Cream Rounded Pill Container (Search | Wishlist | Bag) */}
            <div className="flex items-center rounded-full bg-[#F5EFE6] border border-[#E5D9C8]/75 px-1 py-0.5 shrink-0">
              <button
                type="button"
                onClick={() => setIsSearchOpen(true)}
                aria-label="Search products"
                className="w-8 h-8 min-[375px]:w-[34px] min-[375px]:h-[34px] flex items-center justify-center text-[#292622] active:scale-95 transition-transform"
              >
                <Search className="w-[16px] h-[16px] stroke-[1.75]" />
              </button>

              <span className="h-4 w-px bg-[#D7C9B8]/90" aria-hidden="true" />

              <button
                type="button"
                onClick={() => setIsWishlistOpen(true)}
                aria-label={`Wishlist (${wishlist.length} items)`}
                className="relative w-8 h-8 min-[375px]:w-[34px] min-[375px]:h-[34px] flex items-center justify-center text-[#651728] active:scale-95 transition-transform"
              >
                <Heart className="w-[16px] h-[16px] stroke-[1.75]" />
                {wishlist.length > 0 && (
                  <span className="absolute -top-0.5 -right-0.5 min-w-[15px] h-[15px] px-1 bg-[#651728] text-white text-[9px] font-semibold flex items-center justify-center rounded-full">
                    {wishlist.length}
                  </span>
                )}
              </button>

              <span className="h-4 w-px bg-[#D7C9B8]/90" aria-hidden="true" />

              <button
                type="button"
                onClick={() => setIsBagOpen(true)}
                aria-label={`Shopping bag (${bagCount} items)`}
                className="relative w-8 h-8 min-[375px]:w-[34px] min-[375px]:h-[34px] flex items-center justify-center text-[#292622] active:scale-95 transition-transform"
              >
                <ShoppingBag className="w-[16px] h-[16px] stroke-[1.75]" />
                {bagCount > 0 && (
                  <span className="absolute -top-0.5 -right-0.5 min-w-[16px] h-[16px] px-1 bg-[#651728] text-white text-[9.5px] font-semibold flex items-center justify-center rounded-full">
                    {bagCount}
                  </span>
                )}
              </button>
            </div>
          </div>

          {/* =================================================================
            DESKTOP & TABLET HEADER (>= 768px): Unchanged
           ================================================================= */}
          <div className="hidden md:flex max-w-[1440px] mx-auto px-6 lg:px-10 items-center justify-between gap-4">
            {/* Tablet Menu & Search Left */}
            <div className="flex items-center gap-0.5 lg:hidden shrink-0">
              <button
                type="button"
                onClick={() => setMobileMenuOpen(true)}
                aria-label="Open navigation menu"
                className="w-10 h-11 -ml-1.5 flex items-center justify-center text-[#282521] hover:text-[#AD9065] active:scale-95 transition-all"
              >
                <Menu className="w-5 h-5 stroke-[1.5]" />
              </button>
              <button
                type="button"
                onClick={() => setIsSearchOpen(true)}
                aria-label="Search products"
                className="w-10 h-11 flex items-center justify-center text-[#282521] hover:text-[#AD9065] active:scale-95 transition-all"
              >
                <Search className="w-4 h-4 stroke-[1.5]" />
              </button>
            </div>

            {/* Brand Logo */}
            <Link to="/" className="flex items-center gap-2 sm:gap-3 shrink-0 min-w-0">
              <img
                src="/images/logo-emblem.png"
                alt=""
                className="h-10 sm:h-12 lg:h-13 w-auto object-contain"
              />
              <img
                src="/images/logo-text.png"
                alt={`${siteConfig.brandName} ${siteConfig.brandSubtitle}`}
                className="h-[22px] sm:h-7 lg:h-9 w-auto object-contain"
              />
            </Link>

            {/* Desktop Primary Navigation (100% Dynamic from Admin Categories) */}
            <nav
              aria-label="Primary Navigation"
              className="hidden lg:flex items-center gap-8"
            >
              <div onMouseEnter={() => setActiveMegaMenu(null)} className="relative py-1">
                <Link
                  to="/"
                  className={`text-xs tracking-[0.2em] uppercase font-medium transition-colors pb-1 border-b ${location.pathname === '/'
                      ? 'text-[#111111] border-[#111111]'
                      : 'text-[#111111]/80 border-transparent hover:text-[#111111]'
                    }`}
                >
                  HOME
                </Link>
              </div>
              {dynamicCategories.map((cat) => {
                const isOpen = activeMegaMenu === cat.slug;
                return (
                  <div
                    key={cat.slug}
                    onMouseEnter={() =>
                      setActiveMegaMenu(cat.subcategories.length > 0 ? cat.slug : null)
                    }
                    className="relative py-1"
                  >
                    <Link
                      to={`/collections/${cat.slug}`}
                      className={`text-xs tracking-[0.2em] uppercase font-medium transition-colors pb-1 border-b ${isOpen || location.pathname.startsWith(`/collections/${cat.slug}`)
                          ? 'text-[#111111] border-[#111111]'
                          : 'text-[#111111]/80 border-transparent hover:text-[#111111]'
                        }`}
                    >
                      {cat.name}
                    </Link>
                  </div>
                );
              })}
            </nav>

            {/* Right Utility Icons */}
            <div className="flex items-center gap-1 sm:gap-3 shrink-0">
              <button
                type="button"
                onClick={() => setIsSearchOpen(true)}
                aria-label="Search products"
                className="hidden lg:inline-flex p-2 text-[#111111] hover:opacity-65 transition-opacity"
              >
                <Search className="w-[18px] h-[18px] stroke-[1.5]" />
              </button>

              {!user ? (
                <Link
                  to="/login"
                  aria-label="Login"
                  className="inline-flex items-center gap-1.5 px-2.5 sm:px-3.5 py-1.5 min-h-[36px] border border-[#651728]/30 text-[#651728] hover:border-[#651728] hover:bg-[#651728] hover:text-[#FCFAF7] text-[10px] sm:text-[11px] uppercase tracking-[0.14em] font-medium transition-colors shrink-0"
                >
                  <User className="w-3.5 h-3.5 sm:w-4 sm:h-4 stroke-[1.5]" />
                  <span>Login</span>
                </Link>
              ) : (
                <div ref={accountMenuRef} className="relative">
                  <button
                    type="button"
                    onClick={() => setAccountMenuOpen((o) => !o)}
                    aria-expanded={accountMenuOpen}
                    aria-label="Account menu"
                    className="inline-flex items-center gap-1.5 px-2 sm:px-3 py-1.5 min-h-[36px] border border-[#111111]/20 bg-[#E4D7C5]/35 text-[#111111] hover:border-[#111111] text-[11px] uppercase tracking-[0.12em] font-medium transition-colors"
                  >
                    <User className="w-3.5 h-3.5 sm:w-4 sm:h-4 stroke-[1.5] text-[#111111]" />
                    <span className="hidden sm:inline max-w-[110px] truncate">{firstName}</span>
                    <ChevronDown className="w-3 h-3 opacity-70" />
                  </button>

                  {accountMenuOpen && (
                    <div className="absolute right-0 mt-2 w-52 bg-[#F8F5EF] border border-[#282521]/15 shadow-lg py-1.5 z-50 text-xs">
                      <div className="px-4 py-2 border-b border-[#282521]/10">
                        <p className="font-medium text-[#282521] truncate">{user.name}</p>
                        <p className="text-[10px] text-[#282521]/60 truncate">{user.email}</p>
                      </div>
                      {isAdmin ? (
                        <>
                          <a
                            href={ADMIN_URL}
                            className="flex items-center gap-2 px-4 py-2.5 text-[#282521] hover:bg-[#E4D7C5]/40 transition-colors"
                          >
                            <ShieldCheck className="w-3.5 h-3.5 text-[#AD9065]" />
                            <span>Admin Dashboard</span>
                          </a>
                          <button
                            type="button"
                            onClick={async () => {
                              setAccountMenuOpen(false);
                              await logoutCustomer();
                              navigate('/');
                            }}
                            className="w-full flex items-center gap-2 px-4 py-2.5 text-left text-red-800 hover:bg-red-50 transition-colors"
                          >
                            <LogOut className="w-3.5 h-3.5" />
                            <span>Logout</span>
                          </button>
                        </>
                      ) : (
                        <>
                          <Link
                            to="/account"
                            onClick={() => setAccountMenuOpen(false)}
                            className="block px-4 py-2.5 text-[#282521] hover:bg-[#E4D7C5]/40 transition-colors"
                          >
                            My Account
                          </Link>
                          <Link
                            to="/account?tab=orders"
                            onClick={() => setAccountMenuOpen(false)}
                            className="block px-4 py-2.5 text-[#282521] hover:bg-[#E4D7C5]/40 transition-colors"
                          >
                            My Orders
                          </Link>
                          <button
                            type="button"
                            onClick={() => {
                              setAccountMenuOpen(false);
                              setIsWishlistOpen(true);
                            }}
                            className="w-full text-left px-4 py-2.5 text-[#282521] hover:bg-[#E4D7C5]/40 transition-colors"
                          >
                            Wishlist ({wishlist.length})
                          </button>
                          <button
                            type="button"
                            onClick={async () => {
                              setAccountMenuOpen(false);
                              await logoutCustomer();
                              navigate('/');
                            }}
                            className="w-full flex items-center gap-2 px-4 py-2.5 text-left text-red-800 hover:bg-red-50 border-t border-[#282521]/10 transition-colors"
                          >
                            <LogOut className="w-3.5 h-3.5" />
                            <span>Logout</span>
                          </button>
                        </>
                      )}
                    </div>
                  )}
                </div>
              )}

              <button
                type="button"
                onClick={() => setIsWishlistOpen(true)}
                aria-label={`Wishlist (${wishlist.length} items)`}
                className="relative w-10 h-11 md:w-auto md:h-auto md:p-2 flex items-center justify-center text-[#111111] hover:opacity-65 active:scale-95 transition-all"
              >
                <Heart className="w-[18px] h-[18px] stroke-[1.5]" />
                {wishlist.length > 0 && (
                  <span className="absolute top-1.5 right-1 md:top-1 md:right-0.5 min-w-[15px] h-[15px] px-1 bg-[#111111] text-white text-[9px] font-medium flex items-center justify-center rounded-full">
                    {wishlist.length}
                  </span>
                )}
              </button>

              <button
                type="button"
                onClick={() => setIsBagOpen(true)}
                aria-label={`Shopping bag (${bagCount} items)`}
                className="relative w-10 h-11 md:w-auto md:h-auto md:p-2 -mr-1 text-[#111111] hover:opacity-65 active:scale-95 transition-all flex items-center justify-center gap-1.5"
              >
                <ShoppingBag className="w-[18px] h-[18px] stroke-[1.5]" />
                {bagCount > 0 && (
                  <span className="absolute top-1.5 right-1 md:static min-w-[15px] h-[15px] md:min-w-[17px] md:h-[17px] px-1 bg-[#282521] text-[#F8F5EF] text-[9px] md:text-[10px] font-medium flex items-center justify-center rounded-full">
                    {bagCount}
                  </span>
                )}
              </button>
            </div>
          </div>
        </div>

        {/* Desktop Mega Menu */}
        <AnimatePresence>
          {activeCategoryObj && (
            <motion.div
              initial={{ opacity: 0, y: -6 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -6 }}
              transition={{ duration: 0.22, ease: [0.22, 1, 0.36, 1] }}
              className="hidden lg:block absolute left-0 right-0 bg-[#F8F5EF] border-b border-[#282521]/12 shadow-sm"
            >
              <div className="max-w-[1440px] mx-auto px-10 py-10 grid grid-cols-12 gap-8">
                {/* Dynamic Subcategories List */}
                <div className="col-span-7">
                  <p className="text-[11px] uppercase tracking-[0.2em] text-[#111111]/60 mb-4 font-medium">
                    {activeCategoryObj.name} Categories
                  </p>
                  <div className="grid grid-cols-2 gap-x-6 gap-y-2.5">
                    {activeCategoryObj.subcategories.map((sub) => (
                      <Link
                        key={sub.id}
                        to={`/collections/${activeCategoryObj.slug}?subcategory=${sub.id}`}
                        className="text-sm text-[#111111]/85 hover:text-[#111111] transition-colors py-0.5"
                      >
                        {sub.name}
                      </Link>
                    ))}
                  </div>
                  <Link
                    to={`/collections/${activeCategoryObj.slug}`}
                    className="inline-flex items-center gap-2 mt-6 text-xs uppercase tracking-[0.16em] text-[#111111] hover:opacity-70 border-b border-[#111111]/30 pb-1 transition-opacity"
                  >
                    View All {activeCategoryObj.name}
                    <ArrowRight className="w-3.5 h-3.5" />
                  </Link>
                </div>

                {/* Featured Category Imagery */}
                <div className="col-span-5">
                  <Link
                    to={`/collections/${activeCategoryObj.slug}`}
                    className="group relative block overflow-hidden bg-[#E4D7C5] aspect-[16/10]"
                  >
                    <img
                      src={activeCategoryObj.image}
                      alt={activeCategoryObj.name}
                      className="w-full h-full object-cover transition-transform duration-700 group-hover:scale-105"
                    />
                    <div className="absolute inset-0 bg-gradient-to-t from-[#111111]/55 via-transparent to-transparent" />
                    <div className="absolute bottom-4 left-4 right-4 text-[#FCFAF7]">
                      <p className="text-[10px] uppercase tracking-[0.18em] opacity-85">Collection</p>
                      <p className="font-serif text-xl">{activeCategoryObj.name}</p>
                    </div>
                  </Link>
                </div>
              </div>
            </motion.div>
          )}
        </AnimatePresence>
      </header>

      {/* =================================================================
          MOBILE NAVIGATION DRAWER (Outside <header> for clean fixed viewport)
         ================================================================= */}
      <AnimatePresence>
        {mobileMenuOpen && (
          <>
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              transition={{ duration: 0.25 }}
              onClick={() => setMobileMenuOpen(false)}
              className="fixed inset-0 bg-[#292622]/50 backdrop-blur-[2px] z-50 lg:hidden"
            />
            <motion.aside
              initial={{ x: '-100%' }}
              animate={{ x: 0 }}
              exit={{ x: '-100%' }}
              transition={{ duration: 0.32, ease: [0.22, 1, 0.36, 1] }}
              className="fixed top-0 left-0 bottom-0 h-[100dvh] w-[88vw] max-w-[380px] bg-[#FCFAF7] z-50 lg:hidden flex flex-col overflow-hidden shadow-[12px_0_40px_rgba(41,38,34,0.18)]"
            >
              {/* Drawer Top Brand Bar */}
              <div className="flex items-center justify-between px-5 py-4 bg-[#F5F0E8] border-b border-[#E9DFD1] shrink-0">
                <Link
                  to="/"
                  onClick={() => setMobileMenuOpen(false)}
                  className="flex items-center gap-2.5"
                >
                  <img
                    src="/images/logo-emblem.png"
                    alt=""
                    className="h-10 w-auto object-contain"
                  />
                  <img
                    src="/images/logo-text.png"
                    alt={siteConfig.brandName}
                    className="h-5 w-auto object-contain"
                  />
                </Link>
                <button
                  type="button"
                  onClick={() => setMobileMenuOpen(false)}
                  aria-label="Close navigation menu"
                  className="w-9 h-9 rounded-full border border-[#C5B6A5]/60 bg-[#FCFAF7] flex items-center justify-center text-[#651728] active:scale-95 transition-transform"
                >
                  <X className="w-4 h-4 stroke-[1.8]" />
                </button>
              </div>

              {/* Quick Search Trigger */}
              <div className="px-5 pt-4 pb-2 shrink-0">
                <button
                  type="button"
                  onClick={() => {
                    setMobileMenuOpen(false);
                    setIsSearchOpen(true);
                  }}
                  className="w-full flex items-center gap-2.5 px-3.5 py-2.5 rounded-full bg-[#F5F0E8] border border-[#E9DFD1] text-left text-xs text-[#292622]/65 hover:border-[#B89A68] transition-colors"
                >
                  <Search className="w-4 h-4 text-[#651728] stroke-[1.7] shrink-0" />
                  <span>Search silk, lace, lining, pearls...</span>
                </button>
              </div>

              {/* Smooth Scrollable Navigation Body */}
              <div
                data-lenis-prevent
                className="flex-1 overflow-y-auto overscroll-contain px-5 py-3 space-y-1.5"
              >
                <Link
                  to="/"
                  onClick={() => setMobileMenuOpen(false)}
                  className={`flex items-center justify-between py-2.5 px-3 rounded-[10px] text-xs tracking-[0.18em] uppercase font-semibold transition-colors ${location.pathname === '/'
                      ? 'bg-[#651728] text-[#FCFAF7]'
                      : 'text-[#292622] hover:bg-[#F5F0E8]'
                    }`}
                >
                  <span>Home</span>
                  <ArrowRight className="w-3.5 h-3.5 opacity-75" />
                </Link>

                {/* Category Accordions with Swatch Thumbnails */}
                <div className="pt-2 space-y-2">
                  <p className="px-1 text-[10px] uppercase tracking-[0.22em] text-[#B89A68] font-semibold">
                    Collections
                  </p>
                  {dynamicCategories.map((cat) => {
                    const hasSubs = cat.subcategories.length > 0;
                    const isExpanded = expandedMobileCat === cat.slug;
                    return (
                      <div
                        key={cat.slug}
                        className="rounded-[12px] border border-[#E9DFD1] bg-[#FFFFFF] overflow-hidden"
                      >
                        <div className="flex items-center justify-between p-2.5">
                          <Link
                            to={`/collections/${cat.slug}`}
                            onClick={() => setMobileMenuOpen(false)}
                            className="flex items-center gap-3 flex-1 min-w-0"
                          >
                            <img
                              src={cat.image}
                              alt=""
                              className="w-9 h-9 rounded-[8px] object-cover bg-[#F5F0E8] shrink-0"
                            />
                            <div className="min-w-0">
                              <span className="block font-serif text-[18px] leading-tight text-[#111111]">
                                {cat.name}
                              </span>
                              {hasSubs && (
                                <span className="block text-[10px] text-[#292622]/55 truncate">
                                  {cat.subcategories.length} styles
                                </span>
                              )}
                            </div>
                          </Link>
                          {hasSubs ? (
                            <button
                              type="button"
                              onClick={() => setExpandedMobileCat(isExpanded ? null : cat.slug)}
                              aria-label={`Toggle ${cat.name} subcategories`}
                              className="w-9 h-9 rounded-full flex items-center justify-center text-[#111111] hover:bg-[#F5F0E8] transition-colors shrink-0"
                            >
                              <ChevronDown
                                className={`w-4 h-4 transition-transform duration-200 ${isExpanded ? 'rotate-180' : ''
                                  }`}
                              />
                            </button>
                          ) : (
                            <Link
                              to={`/collections/${cat.slug}`}
                              onClick={() => setMobileMenuOpen(false)}
                              aria-label={`Open ${cat.name}`}
                              className="w-9 h-9 rounded-full flex items-center justify-center text-[#111111]/70 hover:bg-[#F5F0E8] transition-colors shrink-0"
                            >
                              <ArrowRight className="w-4 h-4" />
                            </Link>
                          )}
                        </div>

                        <AnimatePresence initial={false}>
                          {hasSubs && isExpanded && (
                            <motion.div
                              initial={{ height: 0, opacity: 0 }}
                              animate={{ height: 'auto', opacity: 1 }}
                              exit={{ height: 0, opacity: 0 }}
                              transition={{ duration: 0.22 }}
                              className="overflow-hidden border-t border-[#F5F0E8]"
                            >
                              <div className="p-2.5 bg-[#FCFAF7] flex flex-wrap gap-1.5">
                                {cat.subcategories.map((sub) => (
                                  <Link
                                    key={sub.id}
                                    to={`/collections/${cat.slug}?subcategory=${sub.id}`}
                                    onClick={() => setMobileMenuOpen(false)}
                                    className="px-3 py-1.5 rounded-full border border-[#E9DFD1] bg-[#FFFFFF] text-[11.5px] text-[#111111]/85 hover:border-[#111111] transition-colors"
                                  >
                                    {sub.name}
                                  </Link>
                                ))}
                              </div>
                            </motion.div>
                          )}
                        </AnimatePresence>
                      </div>
                    );
                  })}
                </div>

                {/* Editorial Quick Links */}
                <div className="pt-3 border-t border-[#E9DFD1] space-y-1">
                  <Link
                    to="/about"
                    onClick={() => setMobileMenuOpen(false)}
                    className="block py-2 px-2 text-xs tracking-[0.16em] uppercase text-[#292622]/80"
                  >
                    About Us
                  </Link>
                  <Link
                    to="/contact"
                    onClick={() => setMobileMenuOpen(false)}
                    className="block py-2 px-2 text-xs tracking-[0.16em] uppercase text-[#292622]/80"
                  >
                    Contact &amp; Enquiries
                  </Link>
                </div>
              </div>

              {/* Drawer Bottom Account Footer */}
              <div className="p-4 pb-[max(1rem,env(safe-area-inset-bottom))] border-t border-[#E9DFD1] bg-[#F5F0E8] flex items-center justify-between gap-2.5 shrink-0">
                {user ? (
                  <>
                    {isAdmin ? (
                      <a
                        href={ADMIN_URL}
                        className="flex-1 py-2.5 px-4 rounded-full bg-[#651728] text-[#FCFAF7] flex items-center justify-center gap-2 text-xs uppercase tracking-[0.14em] font-medium"
                      >
                        <ShieldCheck className="w-4 h-4 stroke-[1.6]" /> Admin
                      </a>
                    ) : (
                      <Link
                        to="/account"
                        onClick={() => setMobileMenuOpen(false)}
                        className="flex-1 py-2.5 px-4 rounded-full bg-[#651728] text-[#FCFAF7] flex items-center justify-center gap-2 text-xs uppercase tracking-[0.14em] font-medium"
                      >
                        <User className="w-4 h-4 stroke-[1.6]" /> {firstName || 'Account'}
                      </Link>
                    )}
                    <button
                      type="button"
                      onClick={async () => {
                        setMobileMenuOpen(false);
                        await logoutCustomer();
                        navigate('/');
                      }}
                      className="py-2.5 px-4 rounded-full border border-[#651728]/35 text-[#651728] flex items-center justify-center gap-1.5 text-xs uppercase tracking-[0.14em] font-medium"
                    >
                      <LogOut className="w-3.5 h-3.5 stroke-[1.6]" /> Logout
                    </button>
                  </>
                ) : (
                  <>
                    <Link
                      to="/login"
                      onClick={() => setMobileMenuOpen(false)}
                      className="flex-1 py-2.5 px-4 rounded-full bg-[#651728] text-[#FCFAF7] flex items-center justify-center gap-2 text-xs uppercase tracking-[0.14em] font-medium"
                    >
                      <User className="w-4 h-4 stroke-[1.6]" /> Login
                    </Link>
                    <button
                      type="button"
                      onClick={() => {
                        setMobileMenuOpen(false);
                        setIsWishlistOpen(true);
                      }}
                      className="py-2.5 px-4 rounded-full border border-[#651728]/35 bg-[#FCFAF7] text-[#651728] flex items-center justify-center gap-1.5 text-xs uppercase tracking-[0.14em] font-medium"
                    >
                      <Heart className="w-3.5 h-3.5 stroke-[1.6]" /> ({wishlist.length})
                    </button>
                  </>
                )}
              </div>
            </motion.aside>
          </>
        )}
      </AnimatePresence>
    </>
  );
}
