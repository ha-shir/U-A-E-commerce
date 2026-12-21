import { createContext, useContext, useState, useEffect, useCallback } from 'react';
import { siteConfig } from '../data/siteConfig';
import { apiRequest, setInMemoryAccessToken } from '../services/api';

const StoreContext = createContext(null);

const STORAGE_KEYS = {
  bag: 'maison_etoffe_bag_v1',
  wishlist: 'maison_etoffe_wishlist_v1',
};

export function getSafeRedirectPath(target, fallback = '/account') {
  if (!target || typeof target !== 'string') return fallback;
  if (!target.startsWith('/') || target.startsWith('//')) return fallback;
  return target;
}

export function StoreProvider({ children }) {
  const [bag, setBag] = useState(() => {
    try {
      const saved = localStorage.getItem(STORAGE_KEYS.bag);
      return saved ? JSON.parse(saved) : [];
    } catch {
      return [];
    }
  });

  const [wishlist, setWishlist] = useState(() => {
    try {
      const saved = localStorage.getItem(STORAGE_KEYS.wishlist);
      return saved ? JSON.parse(saved) : [];
    } catch {
      return [];
    }
  });

  const [user, setUser] = useState(null);
  const [authLoading, setAuthLoading] = useState(true);
  const [liveSettings, setLiveSettings] = useState(null);
  const [liveCategories, setLiveCategories] = useState(null);
  const [liveCategoryList, setLiveCategoryList] = useState([]);
  const [liveHomepage, setLiveHomepage] = useState(null);
  const [charityStats, setCharityStats] = useState({
    totalOrders: 0,
    totalCharityAmount: 0,
    lastCollectedAmount: 0,
    lastClearedAt: null,
    contributionPerOrder: 10,
    currency: 'INR',
    loaded: false,
  });

  const [isBagOpen, setIsBagOpen] = useState(false);
  const [isWishlistOpen, setIsWishlistOpen] = useState(false);
  const [isSearchOpen, setIsSearchOpen] = useState(false);
  const [isAccountOpen, setIsAccountOpen] = useState(false);
  const [quickViewProduct, setQuickViewProduct] = useState(null);

  const refreshUser = useCallback(async () => {
    try {
      const d = await apiRequest('/auth/me');
      setUser(d?.user || null);
      return d?.user || null;
    } catch {
      setUser(null);
      setInMemoryAccessToken(null);
      return null;
    }
  }, []);

  const refreshCharityStats = useCallback(async () => {
    try {
      const d = await apiRequest('/charity/stats');
      if (d?.stats) {
        setCharityStats({
          totalOrders: Number(d.stats.totalOrders) || 0,
          totalCharityAmount: Number(d.stats.totalCharityAmount) || 0,
          lastCollectedAmount: Number(d.stats.lastCollectedAmount) || 0,
          lastClearedAt: d.stats.lastClearedAt || null,
          contributionPerOrder: Number(d.stats.contributionPerOrder) || 10,
          currency: d.stats.currency || 'INR',
          loaded: true,
        });
      }
    } catch {
      // ignore transient stats error
    }
  }, []);

  // Hydrate live backend settings, categories, homepage CMS, and session if API is available
  useEffect(() => {
    apiRequest('/settings')
      .then((d) => {
        if (d?.settings) {
          setLiveSettings(d.settings);
          setCharityStats((prev) =>
            prev.loaded
              ? prev
              : {
                totalOrders: Number(d.settings.charityOrdersCount) || 0,
                totalCharityAmount: Number(d.settings.charityTotal) || 0,
                lastCollectedAmount: Number(d.settings.lastCharityCollectedAmount) || 0,
                lastClearedAt: d.settings.lastCharityClearedAt || null,
                contributionPerOrder: 10,
                currency: 'INR',
                loaded: true,
              }
          );
        }
      })
      .catch(() => { });

    refreshCharityStats();

    apiRequest('/categories')
      .then((d) => {
        if (d?.tree) setLiveCategories(d.tree);
        if (d?.categories) setLiveCategoryList(d.categories);
      })
      .catch(() => { });

    apiRequest('/homepage')
      .then((d) => d && setLiveHomepage(d))
      .catch(() => { });

    // Clean up any legacy insecure local user key
    localStorage.removeItem('maison_etoffe_dev_user');
    localStorage.removeItem('maison_etoffe_access_token');

    refreshUser().finally(() => setAuthLoading(false));
  }, [refreshUser, refreshCharityStats]);

  useEffect(() => {
    const onFocus = () => {
      refreshCharityStats();
      apiRequest('/settings')
        .then((d) => d?.settings && setLiveSettings(d.settings))
        .catch(() => { });
      apiRequest('/homepage')
        .then((d) => d && setLiveHomepage(d))
        .catch(() => { });
    };
    window.addEventListener('focus', onFocus);
    return () => window.removeEventListener('focus', onFocus);
  }, [refreshCharityStats]);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEYS.bag, JSON.stringify(bag));
    } catch {
      // ignore storage errors
    }
  }, [bag]);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEYS.wishlist, JSON.stringify(wishlist));
    } catch {
      // ignore storage errors
    }
  }, [wishlist]);

  const loginCustomer = async (email, password, rememberMe = true) => {
    const data = await apiRequest('/auth/login', {
      method: 'POST',
      body: JSON.stringify({ email, password, rememberMe }),
    });
    if (data.accessToken) setInMemoryAccessToken(data.accessToken);
    setUser(data.user);
    await apiRequest('/cart/merge', { method: 'POST', body: JSON.stringify({}) }).catch(() => { });
    return data.user;
  };

  const registerCustomer = async (payload) => {
    const data = await apiRequest('/auth/register', {
      method: 'POST',
      body: JSON.stringify(payload),
    });
    if (data.accessToken) setInMemoryAccessToken(data.accessToken);
    setUser(data.user);
    await apiRequest('/cart/merge', { method: 'POST', body: JSON.stringify({}) }).catch(() => { });
    return data.user;
  };

  const logoutCustomer = async () => {
    await apiRequest('/auth/logout', { method: 'POST', body: JSON.stringify({}) }).catch(() => { });
    setInMemoryAccessToken(null);
    localStorage.removeItem('maison_etoffe_access_token');
    localStorage.removeItem('maison_etoffe_dev_user');
    setUser(null);
  };

  const formatPrice = (amount) => {
    const num = Number(amount) || 0;
    const symbol = liveSettings?.currencySymbol || siteConfig.currency.symbol;
    return `${symbol}${num.toLocaleString('en-IN', {
      minimumFractionDigits: num % 1 === 0 ? 0 : 2,
      maximumFractionDigits: 2,
    })}`;
  };

  const formatCardPrice = (amount) => {
    const num = Number(amount) || 0;
    return `Rs. ${num.toLocaleString('en-IN', {
      minimumFractionDigits: 2,
      maximumFractionDigits: 2,
    })}`;
  };

  const getUnitLabel = (unit, qty = 1) => {
    const labels = {
      meter: qty === 1 ? 'meter' : 'meters',
      piece: qty === 1 ? 'piece' : 'pieces',
      pack: qty === 1 ? 'pack' : 'packs',
      scoop: qty === 1 ? 'scoop' : 'scoops',
      roll: qty === 1 ? 'roll' : 'rolls',
      gram: qty === 1 ? 'gram' : 'grams',
      kilogram: qty === 1 ? 'kg' : 'kgs',
    };
    return labels[unit] || unit;
  };

  const addToBag = (product, quantity, selectedColor, variantId = null, options = {}) => {
    const { openDrawer = true } = options;
    const color = selectedColor || product.colors?.[0] || { name: 'Standard', hex: '#F4EFE6' };
    const qty = Number(quantity) || product.minOrderQty || product.minOrderQuantity || 1;
    const effectivePrice =
      color?.price !== null && color?.price !== undefined && color?.price !== ''
        ? Number(color.price)
        : product.price;
    const effectiveSku = (color?.sku || '').trim() || product.sku || '';
    const itemProduct =
      effectivePrice !== product.price || effectiveSku !== product.sku
        ? { ...product, price: effectivePrice, sku: effectiveSku }
        : product;

    setBag((prev) => {
      const existingIndex = prev.findIndex(
        (item) => item.product.id === itemProduct.id && item.color.name === color.name
      );
      if (existingIndex > -1) {
        const updated = [...prev];
        updated[existingIndex] = {
          ...updated[existingIndex],
          product: itemProduct,
          quantity: Number((updated[existingIndex].quantity + qty).toFixed(2)),
        };
        return updated;
      }
      return [...prev, { product: itemProduct, quantity: qty, color, variantId }];
    });

    if (product._id) {
      apiRequest('/cart/items', {
        method: 'POST',
        body: JSON.stringify({
          productId: product._id,
          variantId,
          quantity: qty,
          selectedColor: color.name,
        }),
      }).catch(() => { });
    }

    if (openDrawer) setIsBagOpen(true);
  };

  const updateBagQuantity = (productId, colorName, nextQty) => {
    setBag((prev) =>
      prev.map((item) => {
        if (item.product.id === productId && item.color.name === colorName) {
          const min = item.product.minOrderQty || item.product.minOrderQuantity || 1;
          const clamped = Math.max(min, Number(nextQty));
          return { ...item, quantity: Number(clamped.toFixed(2)) };
        }
        return item;
      })
    );
  };

  const removeFromBag = (productId, colorName) => {
    setBag((prev) =>
      prev.filter((item) => !(item.product.id === productId && item.color.name === colorName))
    );
  };

  const clearBag = () => setBag([]);

  const toggleWishlist = (product) => {
    setWishlist((prev) => {
      const exists = prev.some((p) => p.id === product.id);
      if (exists) return prev.filter((p) => p.id !== product.id);
      return [...prev, product];
    });
  };

  const isInWishlist = (productId) => wishlist.some((p) => p.id === productId);

  const bagSubtotal = bag.reduce((sum, item) => sum + item.product.price * item.quantity, 0);
  const bagCount = bag.length;

  const findLiveCategory = useCallback(
    (rawSlug) => {
      if (!rawSlug || !liveCategoryList.length) return null;
      const s = rawSlug.toLowerCase().trim();
      const candidates = [s];
      if (s.endsWith('ies')) candidates.push(s.slice(0, -3) + 'y');
      else if (s.endsWith('s') && s.length > 2) candidates.push(s.slice(0, -1));
      else candidates.push(`${s}s`);
      return liveCategoryList.find((c) => candidates.includes(c.slug?.toLowerCase())) || null;
    },
    [liveCategoryList]
  );

  return (
    <StoreContext.Provider
      value={{
        bag,
        wishlist,
        user,
        authLoading,
        refreshUser,
        liveSettings,
        liveCategories,
        liveCategoryList,
        findLiveCategory,
        liveHomepage,
        charityStats,
        refreshCharityStats,
        bagSubtotal,
        bagCount,
        isBagOpen,
        setIsBagOpen,
        isWishlistOpen,
        setIsWishlistOpen,
        isSearchOpen,
        setIsSearchOpen,
        isAccountOpen,
        setIsAccountOpen,
        quickViewProduct,
        setQuickViewProduct,
        loginCustomer,
        registerCustomer,
        logoutCustomer,
        addToBag,
        updateBagQuantity,
        removeFromBag,
        clearBag,
        toggleWishlist,
        isInWishlist,
        formatPrice,
        formatCardPrice,
        getUnitLabel,
      }}
    >
      {children}
    </StoreContext.Provider>
  );
}

export function useStore() {
  const ctx = useContext(StoreContext);
  if (!ctx) throw new Error('useStore must be used inside StoreProvider');
  return ctx;
}
