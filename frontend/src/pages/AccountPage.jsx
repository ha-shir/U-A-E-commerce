import { useState, useEffect } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import {
  LayoutDashboard,
  User,
  Package,
  Heart,
  MapPin,
  KeyRound,
  LogOut,
  ArrowLeft,
  Trash2,
  Plus,
  ShieldCheck,
} from 'lucide-react';
import { useStore } from '../context/StoreContext';
import { apiRequest } from '../services/api';
import { usePageMeta } from '../hooks/usePageMeta';

const ADMIN_URL = '/admin';

const TABS = [
  { id: 'overview', label: 'Overview', icon: LayoutDashboard },
  { id: 'profile', label: 'My Profile', icon: User },
  { id: 'orders', label: 'My Orders', icon: Package },
  { id: 'wishlist', label: 'Wishlist', icon: Heart },
  { id: 'addresses', label: 'Saved Addresses', icon: MapPin },
  { id: 'password', label: 'Change Password', icon: KeyRound },
];

export default function AccountPage() {
  usePageMeta('My Account', 'Manage your U & A Creations profile, addresses, wishlist, and orders.');
  const navigate = useNavigate();
  const [searchParams, setSearchParams] = useSearchParams();
  const {
    user,
    authLoading,
    refreshUser,
    logoutCustomer,
    wishlist,
    toggleWishlist,
    addToBag,
    bagCount,
    formatPrice,
  } = useStore();

  const activeTab = TABS.some((t) => t.id === searchParams.get('tab'))
    ? searchParams.get('tab')
    : 'overview';

  const setTab = (tabId) => {
    setSearchParams(tabId === 'overview' ? {} : { tab: tabId });
  };

  const [orders, setOrders] = useState([]);
  const [ordersLoading, setOrdersLoading] = useState(false);

  const [profileForm, setProfileForm] = useState({ name: '', phone: '' });
  const [profileMsg, setProfileMsg] = useState('');
  const [profileErr, setProfileErr] = useState('');
  const [profileSaving, setProfileSaving] = useState(false);

  const [addressForm, setAddressForm] = useState({
    label: 'Home',
    fullName: '',
    phone: '',
    line1: '',
    line2: '',
    city: '',
    state: '',
    pincode: '',
    isDefault: false,
  });
  const [showAddressForm, setShowAddressForm] = useState(false);
  const [addressErr, setAddressErr] = useState('');
  const [addressSaving, setAddressSaving] = useState(false);

  const [pwForm, setPwForm] = useState({ currentPassword: '', newPassword: '', confirmPassword: '' });
  const [pwMsg, setPwMsg] = useState('');
  const [pwErr, setPwErr] = useState('');
  const [pwSaving, setPwSaving] = useState(false);

  useEffect(() => {
    if (!authLoading && !user) {
      navigate('/login?redirect=%2Faccount', { replace: true });
    }
  }, [authLoading, user, navigate]);

  useEffect(() => {
    if (!user) return;
    setProfileForm({ name: user.name || '', phone: user.phone || '' });
    setAddressForm((prev) => ({
      ...prev,
      fullName: prev.fullName || user.name || '',
      phone: prev.phone || user.phone || '',
    }));
    setOrdersLoading(true);
    Promise.all([
      apiRequest('/orders/my').catch(() => ({ orders: [] })),
      apiRequest('/enquiries/my').catch(() => ({ enquiries: [] })),
    ])
      .then(([ordRes, enqRes]) => {
        const regularOrders = (ordRes?.orders || []).map((o) => {
          const addr = o.shippingAddress;
          const shippingAddressText = addr
            ? [addr.line1, addr.line2, addr.city, addr.state, addr.pincode]
                .filter(Boolean)
                .join(', ')
            : '';
          return {
            ...o,
            shippingAddressText,
            items: (o.items || []).map((it) => ({
              productId: it.product || '',
              productName: it.productName,
              productSlug: it.productSlug || '',
              sku: it.sku || '',
              imageUrl: it.imageUrl || '',
              colorName: it.variantLabel || 'Standard',
              colorHex: '',
              quantity: it.quantity ?? (it.quantityScaled ? it.quantityScaled / 1000 : 1),
              unit: it.sellingUnit || 'meter',
              unitPrice: it.unitPrice ?? (it.unitPriceMinor ? it.unitPriceMinor / 100 : 0),
              lineTotal: it.lineTotal ?? (it.lineTotalMinor ? it.lineTotalMinor / 100 : 0),
            })),
          };
        });
        const whatsappBookings = (enqRes?.enquiries || []).map((enq) => ({
          _id: enq._id,
          orderNumber: `WA-${String(enq._id).slice(-6).toUpperCase()}`,
          createdAt: enq.createdAt,
          orderStatus: enq.status || 'pending',
          paymentMethod: 'whatsapp',
          customerPhone: enq.customerPhone || '',
          shippingAddressText: enq.shippingAddress || enq.location || '',
          couponCode: enq.couponCode || '',
          discount: enq.discountAmount || 0,
          shipping: enq.shippingAmount || 0,
          total: enq.totalAmount || 0,
          isWhatsappBooking: true,
          items: (enq.items || []).map((it) => ({
            productId: it.productId || '',
            productName: it.productName,
            productSlug: it.productSlug || '',
            sku: it.sku || '',
            imageUrl: it.imageUrl || '',
            colorName: it.colorName || 'Standard',
            colorHex: it.colorHex || '',
            quantity: it.quantity || 1,
            unit: it.unit || 'meter',
            unitPrice: it.unitPrice || (it.quantity ? (it.lineTotal || 0) / it.quantity : 0),
            lineTotal: it.lineTotal || 0,
          })),
        }));
        const merged = [...regularOrders, ...whatsappBookings].sort(
          (a, b) => new Date(b.createdAt) - new Date(a.createdAt)
        );
        setOrders(merged);
      })
      .finally(() => setOrdersLoading(false));
  }, [user]);

  if (authLoading || !user) {
    return (
      <main className="max-w-3xl mx-auto px-4 py-24 text-center">
        <p className="text-xs uppercase tracking-[0.2em] text-[#282521]/60">Loading account...</p>
      </main>
    );
  }

  const isAdmin = ['staff', 'super_admin'].includes(user.role);

  const handleProfileSave = async (e) => {
    e.preventDefault();
    setProfileMsg('');
    setProfileErr('');
    if (profileForm.name.trim().length < 2) {
      setProfileErr('Please enter your full name.');
      return;
    }
    setProfileSaving(true);
    try {
      await apiRequest('/auth/me', {
        method: 'PATCH',
        body: JSON.stringify({
          name: profileForm.name.trim(),
          phone: profileForm.phone.trim(),
        }),
      });
      await refreshUser();
      setProfileMsg('Profile updated successfully.');
    } catch (err) {
      setProfileErr(err.message || 'Unable to update profile.');
    } finally {
      setProfileSaving(false);
    }
  };

  const handleAddAddress = async (e) => {
    e.preventDefault();
    setAddressErr('');
    if (!addressForm.fullName.trim() || !addressForm.line1.trim() || !addressForm.city.trim() || !addressForm.state.trim() || !addressForm.pincode.trim()) {
      setAddressErr('Please fill all required address fields.');
      return;
    }
    setAddressSaving(true);
    try {
      await apiRequest('/auth/addresses', {
        method: 'POST',
        body: JSON.stringify(addressForm),
      });
      await refreshUser();
      setAddressForm({
        label: 'Home',
        fullName: user.name || '',
        phone: user.phone || '',
        line1: '',
        line2: '',
        city: '',
        state: '',
        pincode: '',
        isDefault: false,
      });
      setShowAddressForm(false);
    } catch (err) {
      setAddressErr(err.message || 'Unable to save address.');
    } finally {
      setAddressSaving(false);
    }
  };

  const handleDeleteAddress = async (addressId) => {
    try {
      await apiRequest(`/auth/addresses/${addressId}`, { method: 'DELETE' });
      await refreshUser();
    } catch {
      // ignore
    }
  };

  const handlePasswordChange = async (e) => {
    e.preventDefault();
    setPwMsg('');
    setPwErr('');
    if (!pwForm.currentPassword) {
      setPwErr('Please enter your current password.');
      return;
    }
    if (pwForm.newPassword.length < 8) {
      setPwErr('New password must be at least 8 characters.');
      return;
    }
    if (pwForm.newPassword !== pwForm.confirmPassword) {
      setPwErr('New passwords do not match.');
      return;
    }
    setPwSaving(true);
    try {
      await apiRequest('/auth/change-password', {
        method: 'POST',
        body: JSON.stringify({
          currentPassword: pwForm.currentPassword,
          newPassword: pwForm.newPassword,
        }),
      });
      setPwForm({ currentPassword: '', newPassword: '', confirmPassword: '' });
      setPwMsg('Password updated successfully.');
    } catch (err) {
      setPwErr(err.message || 'Unable to update password.');
    } finally {
      setPwSaving(false);
    }
  };

  return (
    <main className="max-w-[1280px] mx-auto px-4 sm:px-6 lg:px-10 py-10 lg:py-16 space-y-8">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 border-b border-[#282521]/10 pb-6">
        <div>
          <p className="text-[11px] uppercase tracking-[0.22em] text-[#AD9065]">Customer Account</p>
          <h1 className="font-serif text-3xl sm:text-4xl text-[#282521] font-normal mt-1">
            {user.name}
          </h1>
          <p className="text-xs text-[#282521]/65 mt-1">
            {user.email}
            {user.phone ? ` · ${user.phone}` : ''}
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-3">
          <Link
            to="/"
            className="inline-flex items-center gap-2 px-4 py-2.5 bg-[#651728] text-[#FCFAF7] text-xs uppercase tracking-[0.16em] hover:bg-[#48101D] transition-colors"
          >
            <ArrowLeft className="w-3.5 h-3.5" /> Back to Home
          </Link>
          {isAdmin && (
            <a
              href={ADMIN_URL}
              className="inline-flex items-center gap-2 px-4 py-2.5 bg-[#282521] text-[#F8F5EF] text-xs uppercase tracking-[0.16em] hover:bg-[#651728] transition-colors"
            >
              <ShieldCheck className="w-4 h-4" /> Admin Dashboard
            </a>
          )}
          <button
            type="button"
            onClick={async () => {
              await logoutCustomer();
              navigate('/');
            }}
            className="inline-flex items-center gap-2 px-4 py-2.5 border border-[#282521]/25 text-xs uppercase tracking-[0.16em] hover:bg-[#651728] hover:border-[#651728] hover:text-[#FCFAF7] transition-colors"
          >
            <LogOut className="w-3.5 h-3.5" /> Logout
          </button>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-10">
        {/* Sidebar / Mobile Tabs */}
        <aside className="lg:col-span-3">
          <nav
            aria-label="Account navigation"
            className="flex lg:flex-col gap-1.5 overflow-x-auto pb-2 lg:pb-0"
          >
            {TABS.map((t) => {
              const Icon = t.icon;
              const active = activeTab === t.id;
              return (
                <button
                  key={t.id}
                  type="button"
                  onClick={() => setTab(t.id)}
                  className={`flex items-center gap-2.5 px-4 py-3 text-xs uppercase tracking-[0.14em] whitespace-nowrap transition-colors border ${
                    active
                      ? 'bg-[#282521] text-[#F8F5EF] border-[#282521]'
                      : 'bg-transparent text-[#282521]/80 border-[#282521]/12 hover:border-[#AD9065]'
                  }`}
                >
                  <Icon className="w-4 h-4 stroke-[1.5]" />
                  <span>{t.label}</span>
                </button>
              );
            })}
          </nav>
        </aside>

        {/* Main Content */}
        <section className="lg:col-span-9 min-w-0">
          {activeTab === 'overview' && (
            <div className="space-y-6">
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
                <div className="p-5 border border-[#282521]/12 bg-[#E4D7C5]/20">
                  <p className="text-[10px] uppercase tracking-[0.18em] text-[#AD9065]">Orders</p>
                  <p className="font-serif text-3xl text-[#282521] mt-1">{orders.length}</p>
                </div>
                <div className="p-5 border border-[#282521]/12 bg-[#E4D7C5]/20">
                  <p className="text-[10px] uppercase tracking-[0.18em] text-[#AD9065]">Wishlist</p>
                  <p className="font-serif text-3xl text-[#282521] mt-1">{wishlist.length}</p>
                </div>
                <div className="p-5 border border-[#282521]/12 bg-[#E4D7C5]/20">
                  <p className="text-[10px] uppercase tracking-[0.18em] text-[#AD9065]">In Bag</p>
                  <p className="font-serif text-3xl text-[#282521] mt-1">{bagCount}</p>
                </div>
                <div className="p-5 border border-[#282521]/12 bg-[#E4D7C5]/20">
                  <p className="text-[10px] uppercase tracking-[0.18em] text-[#AD9065]">Addresses</p>
                  <p className="font-serif text-3xl text-[#282521] mt-1">
                    {user.addresses?.length || 0}
                  </p>
                </div>
              </div>

              <div className="p-6 border border-[#282521]/12 bg-[#E4D7C5]/15 space-y-4">
                <div className="flex items-center justify-between">
                  <h2 className="font-serif text-2xl text-[#282521]">Recent Orders</h2>
                  <button
                    type="button"
                    onClick={() => setTab('orders')}
                    className="text-xs uppercase tracking-[0.16em] text-[#AD9065] hover:underline"
                  >
                    View All
                  </button>
                </div>
                {orders.length === 0 ? (
                  <div className="text-xs text-[#282521]/70 space-y-3">
                    <p>You have not placed any orders yet.</p>
                    <Link
                      to="/collections/fabrics"
                      className="inline-block px-5 py-2.5 bg-[#282521] text-[#F8F5EF] uppercase tracking-[0.16em] hover:bg-[#651728]"
                    >
                      Explore Fabrics
                    </Link>
                  </div>
                ) : (
                  <div className="space-y-3">
                    {orders.slice(0, 3).map((o) => {
                      const firstImg = o.items?.[0]?.imageUrl;
                      return (
                        <div
                          key={o._id}
                          className="p-4 border border-[#282521]/10 bg-[#F8F5EF] flex items-center justify-between gap-3 text-xs"
                        >
                          <div className="flex items-center gap-3 min-w-0">
                            {firstImg ? (
                              <img
                                src={firstImg}
                                alt={o.items?.[0]?.productName || 'Order item'}
                                className="w-11 h-14 object-cover bg-[#E4D7C5]/40 border border-[#282521]/10 shrink-0"
                              />
                            ) : (
                              <div className="w-11 h-14 bg-[#E4D7C5]/40 border border-[#282521]/10 flex items-center justify-center shrink-0">
                                <Package className="w-4 h-4 text-[#282521]/40" />
                              </div>
                            )}
                            <div className="min-w-0">
                              <p className="font-serif text-lg text-[#282521]">{o.orderNumber}</p>
                              <p className="text-[#282521]/75 truncate">
                                {o.items?.map((it) => it.productName).join(', ')}
                              </p>
                              <p className="text-[#282521]/55">
                                {new Date(o.createdAt).toLocaleDateString()} · {o.items?.length} item(s)
                              </p>
                            </div>
                          </div>
                          <div className="flex flex-col sm:flex-row sm:items-center gap-1 sm:gap-4 text-right shrink-0">
                            <span className="uppercase tracking-[0.14em] text-[#AD9065] font-medium">
                              {o.orderStatus}
                            </span>
                            <span className="font-medium">{formatPrice(o.total)}</span>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>
            </div>
          )}

          {activeTab === 'profile' && (
            <div className="border border-[#282521]/12 bg-[#E4D7C5]/15 p-6 sm:p-8 space-y-5 max-w-xl">
              <h2 className="font-serif text-2xl text-[#282521]">My Profile</h2>
              {profileMsg && (
                <div className="p-3 bg-[#AD9065]/12 border border-[#AD9065]/40 text-xs text-[#282521]">
                  {profileMsg}
                </div>
              )}
              {profileErr && (
                <div className="p-3 bg-red-50 border border-red-200 text-xs text-red-800">
                  {profileErr}
                </div>
              )}
              <form onSubmit={handleProfileSave} className="space-y-4 text-xs">
                <div>
                  <label className="block uppercase tracking-[0.16em] text-[#282521]/70 mb-1.5">
                    Full Name
                  </label>
                  <input
                    required
                    value={profileForm.name}
                    onChange={(e) => setProfileForm({ ...profileForm, name: e.target.value })}
                    className="w-full min-h-[44px] px-3.5 py-2.5 bg-[#F8F5EF] border border-[#282521]/20 text-sm focus:outline-none focus:border-[#AD9065]"
                  />
                </div>
                <div>
                  <label className="block uppercase tracking-[0.16em] text-[#282521]/70 mb-1.5">
                    Email Address
                  </label>
                  <input
                    disabled
                    value={user.email}
                    className="w-full min-h-[44px] px-3.5 py-2.5 bg-[#E4D7C5]/35 border border-[#282521]/15 text-sm text-[#282521]/65"
                  />
                </div>
                <div>
                  <label className="block uppercase tracking-[0.16em] text-[#282521]/70 mb-1.5">
                    Phone Number
                  </label>
                  <input
                    value={profileForm.phone}
                    onChange={(e) => setProfileForm({ ...profileForm, phone: e.target.value })}
                    className="w-full min-h-[44px] px-3.5 py-2.5 bg-[#F8F5EF] border border-[#282521]/20 text-sm focus:outline-none focus:border-[#AD9065]"
                  />
                </div>
                <button
                  type="submit"
                  disabled={profileSaving}
                  className="px-6 py-3 bg-[#282521] text-[#F8F5EF] uppercase tracking-[0.18em] hover:bg-[#651728] disabled:opacity-50"
                >
                  {profileSaving ? 'Saving...' : 'Save Profile'}
                </button>
              </form>
            </div>
          )}

          {activeTab === 'orders' && (
            <div className="space-y-4">
              <h2 className="font-serif text-2xl text-[#282521]">My Orders</h2>
              {ordersLoading ? (
                <p className="text-xs text-[#282521]/60">Loading orders...</p>
              ) : orders.length === 0 ? (
                <div className="p-8 border border-[#282521]/12 bg-[#E4D7C5]/15 text-xs text-[#282521]/70 space-y-3">
                  <p>You have not placed any orders yet.</p>
                  <Link
                    to="/collections/fabrics"
                    className="inline-block px-5 py-2.5 bg-[#282521] text-[#F8F5EF] uppercase tracking-[0.16em] hover:bg-[#651728]"
                  >
                    Browse Collections
                  </Link>
                </div>
              ) : (
                <div className="space-y-4">
                  {orders.map((o) => (
                    <div
                      key={o._id}
                      className="border border-[#282521]/12 bg-[#FCFAF7] text-xs overflow-hidden"
                    >
                      {/* Order Header */}
                      <div className="px-5 py-4 bg-[#E4D7C5]/25 border-b border-[#282521]/10 flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                        <div>
                          <div className="flex items-center gap-2.5 flex-wrap">
                            <p className="font-serif text-xl text-[#282521]">{o.orderNumber}</p>
                            {o.isWhatsappBooking && (
                              <span className="px-2 py-0.5 bg-[#282521]/8 text-[10px] uppercase tracking-[0.14em] text-[#282521]/75">
                                WhatsApp Order
                              </span>
                            )}
                          </div>
                          <p className="text-[#282521]/65 mt-0.5">
                            Placed on {new Date(o.createdAt).toLocaleDateString()} · {o.items?.length || 0} item(s)
                          </p>
                        </div>
                        <div className="flex items-center gap-4">
                          <span className="px-2.5 py-1 bg-[#F5EFE6] border border-[#B89A68]/40 uppercase tracking-[0.14em] text-[10px] font-semibold text-[#651728]">
                            {o.orderStatus}
                          </span>
                          <span className="font-serif text-lg text-[#282521] font-medium">
                            {formatPrice(o.total)}
                          </span>
                        </div>
                      </div>

                      {/* Ordered Products with Images & Full Details */}
                      <div className="divide-y divide-[#282521]/10">
                        {(o.items || []).map((item, idx) => {
                          const targetLink = item.productSlug
                            ? `/product/${item.productSlug}`
                            : item.productId
                              ? `/product/${item.productId}`
                              : null;
                          return (
                            <div key={`${o._id}-item-${idx}`} className="p-4 sm:px-5 flex gap-4 items-start">
                              {targetLink ? (
                                <Link
                                  to={targetLink}
                                  className="w-16 h-20 sm:w-20 sm:h-24 bg-[#E4D7C5]/35 border border-[#282521]/10 overflow-hidden shrink-0 block"
                                >
                                  {item.imageUrl ? (
                                    <img
                                      src={item.imageUrl}
                                      alt={item.productName}
                                      className="w-full h-full object-cover"
                                    />
                                  ) : (
                                    <div className="w-full h-full flex items-center justify-center">
                                      <Package className="w-5 h-5 text-[#282521]/35" />
                                    </div>
                                  )}
                                </Link>
                              ) : (
                                <div className="w-16 h-20 sm:w-20 sm:h-24 bg-[#E4D7C5]/35 border border-[#282521]/10 overflow-hidden shrink-0 flex items-center justify-center">
                                  {item.imageUrl ? (
                                    <img
                                      src={item.imageUrl}
                                      alt={item.productName}
                                      className="w-full h-full object-cover"
                                    />
                                  ) : (
                                    <Package className="w-5 h-5 text-[#282521]/35" />
                                  )}
                                </div>
                              )}

                              <div className="flex-1 min-w-0 space-y-1">
                                <div className="flex items-start justify-between gap-3">
                                  {targetLink ? (
                                    <Link
                                      to={targetLink}
                                      className="font-serif text-base sm:text-lg text-[#282521] hover:text-[#651728] transition-colors"
                                    >
                                      {item.productName}
                                    </Link>
                                  ) : (
                                    <p className="font-serif text-base sm:text-lg text-[#282521]">
                                      {item.productName}
                                    </p>
                                  )}
                                  <p className="font-medium text-sm text-[#282521] shrink-0">
                                    {formatPrice(item.lineTotal)}
                                  </p>
                                </div>

                                <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-[11px] text-[#282521]/70">
                                  {item.sku && (
                                    <span>
                                      SKU: <strong className="font-mono text-[#282521]">{item.sku}</strong>
                                    </span>
                                  )}
                                  <span className="inline-flex items-center gap-1.5">
                                    {item.colorHex && (
                                      <span
                                        className="w-2.5 h-2.5 rounded-full border border-[#282521]/25 inline-block"
                                        style={{ backgroundColor: item.colorHex }}
                                      />
                                    )}
                                    Color: <strong className="text-[#282521]">{item.colorName || 'Standard'}</strong>
                                  </span>
                                  <span>
                                    Qty: <strong className="text-[#282521]">{item.quantity} {item.unit}</strong>
                                  </span>
                                  {item.unitPrice > 0 && (
                                    <span>
                                      Unit Price: <strong className="text-[#282521]">{formatPrice(item.unitPrice)}</strong>
                                    </span>
                                  )}
                                </div>
                              </div>
                            </div>
                          );
                        })}
                      </div>

                      {/* Delivery Address & Summary Footer */}
                      {(o.shippingAddressText || o.discount > 0 || o.shipping > 0 || o.couponCode) && (
                        <div className="px-5 py-3 bg-[#F8F5EF] border-t border-[#282521]/10 flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-[11px] text-[#282521]/75">
                          {o.shippingAddressText ? (
                            <p className="truncate sm:max-w-[60%]" title={o.shippingAddressText}>
                              <strong className="uppercase tracking-[0.12em] text-[#282521]">Delivery:</strong>{' '}
                              {o.shippingAddressText}
                              {o.customerPhone ? ` · ${o.customerPhone}` : ''}
                            </p>
                          ) : (
                            <span />
                          )}
                          <div className="flex flex-wrap items-center gap-3">
                            {o.couponCode && (
                              <span className="text-emerald-800">
                                Coupon: <strong>{o.couponCode}</strong> (-{formatPrice(o.discount || 0)})
                              </span>
                            )}
                            {o.shipping !== undefined && (
                              <span>
                                Shipping: {o.shipping === 0 ? 'Complimentary' : formatPrice(o.shipping)}
                              </span>
                            )}
                          </div>
                        </div>
                      )}
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}

          {activeTab === 'wishlist' && (
            <div className="space-y-4">
              <h2 className="font-serif text-2xl text-[#282521]">Saved Wishlist</h2>
              {wishlist.length === 0 ? (
                <div className="p-8 border border-[#282521]/12 bg-[#E4D7C5]/15 text-xs text-[#282521]/70 space-y-3">
                  <p>No items saved to your wishlist yet.</p>
                  <Link
                    to="/collections/fabrics"
                    className="inline-block px-5 py-2.5 bg-[#282521] text-[#F8F5EF] uppercase tracking-[0.16em] hover:bg-[#651728]"
                  >
                    Explore Materials
                  </Link>
                </div>
              ) : (
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
                  {wishlist.map((p) => (
                    <div
                      key={p.id}
                      className="border border-[#282521]/12 bg-[#F8F5EF] flex flex-col justify-between"
                    >
                      <Link to={`/products/${p.slug}`} className="block aspect-[3/4] bg-[#E4D7C5]/35 overflow-hidden">
                        <img
                          src={p.images?.[0]}
                          alt={p.name}
                          className="w-full h-full object-cover"
                        />
                      </Link>
                      <div className="p-4 space-y-3">
                        <div>
                          <Link
                            to={`/products/${p.slug}`}
                            className="font-serif text-lg text-[#282521] hover:text-[#AD9065]"
                          >
                            {p.name}
                          </Link>
                          <p className="text-xs text-[#282521]/70 mt-0.5">
                            {formatPrice(p.price)} / {p.sellingUnit}
                          </p>
                        </div>
                        <div className="flex gap-2">
                          <button
                            type="button"
                            onClick={() => addToBag(p, p.minOrderQty || 1, p.colors?.[0])}
                            className="flex-1 py-2 bg-[#282521] text-[#F8F5EF] text-[10px] uppercase tracking-[0.16em] hover:bg-[#651728]"
                          >
                            Add to Bag
                          </button>
                          <button
                            type="button"
                            onClick={() => toggleWishlist(p)}
                            aria-label="Remove from wishlist"
                            className="px-3 border border-[#282521]/20 text-[#282521]/70 hover:text-red-700"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}

          {activeTab === 'addresses' && (
            <div className="space-y-5">
              <div className="flex items-center justify-between">
                <h2 className="font-serif text-2xl text-[#282521]">Saved Addresses</h2>
                <button
                  type="button"
                  onClick={() => setShowAddressForm((v) => !v)}
                  className="inline-flex items-center gap-1.5 px-4 py-2 bg-[#282521] text-[#F8F5EF] text-xs uppercase tracking-[0.16em] hover:bg-[#651728]"
                >
                  <Plus className="w-3.5 h-3.5" /> Add Address
                </button>
              </div>

              {showAddressForm && (
                <form
                  onSubmit={handleAddAddress}
                  className="p-6 border border-[#282521]/15 bg-[#E4D7C5]/15 space-y-4 text-xs"
                >
                  {addressErr && (
                    <p className="p-3 bg-red-50 border border-red-200 text-red-800">{addressErr}</p>
                  )}
                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                    <input
                      placeholder="Label (Home / Studio)"
                      value={addressForm.label}
                      onChange={(e) => setAddressForm({ ...addressForm, label: e.target.value })}
                      className="px-3.5 py-2.5 bg-[#F8F5EF] border border-[#282521]/20"
                    />
                    <input
                      required
                      placeholder="Full Name"
                      value={addressForm.fullName}
                      onChange={(e) => setAddressForm({ ...addressForm, fullName: e.target.value })}
                      className="px-3.5 py-2.5 bg-[#F8F5EF] border border-[#282521]/20"
                    />
                    <input
                      required
                      placeholder="Phone Number"
                      value={addressForm.phone}
                      onChange={(e) => setAddressForm({ ...addressForm, phone: e.target.value })}
                      className="px-3.5 py-2.5 bg-[#F8F5EF] border border-[#282521]/20"
                    />
                  </div>
                  <input
                    required
                    placeholder="Street Address"
                    value={addressForm.line1}
                    onChange={(e) => setAddressForm({ ...addressForm, line1: e.target.value })}
                    className="w-full px-3.5 py-2.5 bg-[#F8F5EF] border border-[#282521]/20"
                  />
                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                    <input
                      required
                      placeholder="City"
                      value={addressForm.city}
                      onChange={(e) => setAddressForm({ ...addressForm, city: e.target.value })}
                      className="px-3.5 py-2.5 bg-[#F8F5EF] border border-[#282521]/20"
                    />
                    <input
                      required
                      placeholder="State"
                      value={addressForm.state}
                      onChange={(e) => setAddressForm({ ...addressForm, state: e.target.value })}
                      className="px-3.5 py-2.5 bg-[#F8F5EF] border border-[#282521]/20"
                    />
                    <input
                      required
                      placeholder="Pincode"
                      value={addressForm.pincode}
                      onChange={(e) => setAddressForm({ ...addressForm, pincode: e.target.value })}
                      className="px-3.5 py-2.5 bg-[#F8F5EF] border border-[#282521]/20"
                    />
                  </div>
                  <label className="inline-flex items-center gap-2">
                    <input
                      type="checkbox"
                      checked={addressForm.isDefault}
                      onChange={(e) =>
                        setAddressForm({ ...addressForm, isDefault: e.target.checked })
                      }
                      className="accent-[#282521]"
                    />
                    <span>Set as default delivery address</span>
                  </label>
                  <div className="flex gap-3">
                    <button
                      type="submit"
                      disabled={addressSaving}
                      className="px-5 py-2.5 bg-[#282521] text-[#F8F5EF] uppercase tracking-[0.16em] hover:bg-[#651728]"
                    >
                      {addressSaving ? 'Saving...' : 'Save Address'}
                    </button>
                    <button
                      type="button"
                      onClick={() => setShowAddressForm(false)}
                      className="px-5 py-2.5 border border-[#282521]/25 uppercase tracking-[0.16em]"
                    >
                      Cancel
                    </button>
                  </div>
                </form>
              )}

              {(user.addresses || []).length === 0 ? (
                <p className="text-xs text-[#282521]/70">No saved addresses yet.</p>
              ) : (
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  {user.addresses.map((addr) => (
                    <div
                      key={addr._id}
                      className="p-5 border border-[#282521]/12 bg-[#E4D7C5]/15 flex justify-between gap-3 text-xs"
                    >
                      <div className="space-y-1">
                        <div className="flex items-center gap-2">
                          <span className="uppercase tracking-[0.16em] text-[#AD9065] font-medium">
                            {addr.label || 'Address'}
                          </span>
                          {addr.isDefault && (
                            <span className="px-2 py-0.5 bg-[#282521] text-[#F8F5EF] text-[9px] uppercase tracking-[0.14em]">
                              Default
                            </span>
                          )}
                        </div>
                        <p className="font-medium text-[#282521]">{addr.fullName}</p>
                        <p className="text-[#282521]/75">{addr.line1}</p>
                        <p className="text-[#282521]/75">
                          {addr.city}, {addr.state} — {addr.pincode}
                        </p>
                        <p className="text-[#282521]/65">{addr.phone}</p>
                      </div>
                      <button
                        type="button"
                        onClick={() => handleDeleteAddress(addr._id)}
                        aria-label="Delete address"
                        className="p-1.5 text-[#282521]/50 hover:text-red-700 self-start"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}

          {activeTab === 'password' && (
            <div className="border border-[#282521]/12 bg-[#E4D7C5]/15 p-6 sm:p-8 space-y-5 max-w-xl">
              <h2 className="font-serif text-2xl text-[#282521]">Change Password</h2>
              {pwMsg && (
                <div className="p-3 bg-[#AD9065]/12 border border-[#AD9065]/40 text-xs text-[#282521]">
                  {pwMsg}
                </div>
              )}
              {pwErr && (
                <div className="p-3 bg-red-50 border border-red-200 text-xs text-red-800">
                  {pwErr}
                </div>
              )}
              <form onSubmit={handlePasswordChange} className="space-y-4 text-xs">
                <div>
                  <label className="block uppercase tracking-[0.16em] text-[#282521]/70 mb-1.5">
                    Current Password
                  </label>
                  <input
                    type="password"
                    required
                    value={pwForm.currentPassword}
                    onChange={(e) => setPwForm({ ...pwForm, currentPassword: e.target.value })}
                    className="w-full min-h-[44px] px-3.5 py-2.5 bg-[#F8F5EF] border border-[#282521]/20 text-sm focus:outline-none focus:border-[#AD9065]"
                  />
                </div>
                <div>
                  <label className="block uppercase tracking-[0.16em] text-[#282521]/70 mb-1.5">
                    New Password
                  </label>
                  <input
                    type="password"
                    required
                    value={pwForm.newPassword}
                    onChange={(e) => setPwForm({ ...pwForm, newPassword: e.target.value })}
                    placeholder="Minimum 8 characters"
                    className="w-full min-h-[44px] px-3.5 py-2.5 bg-[#F8F5EF] border border-[#282521]/20 text-sm focus:outline-none focus:border-[#AD9065]"
                  />
                </div>
                <div>
                  <label className="block uppercase tracking-[0.16em] text-[#282521]/70 mb-1.5">
                    Confirm New Password
                  </label>
                  <input
                    type="password"
                    required
                    value={pwForm.confirmPassword}
                    onChange={(e) => setPwForm({ ...pwForm, confirmPassword: e.target.value })}
                    className="w-full min-h-[44px] px-3.5 py-2.5 bg-[#F8F5EF] border border-[#282521]/20 text-sm focus:outline-none focus:border-[#AD9065]"
                  />
                </div>
                <button
                  type="submit"
                  disabled={pwSaving}
                  className="px-6 py-3 bg-[#282521] text-[#F8F5EF] uppercase tracking-[0.18em] hover:bg-[#651728] disabled:opacity-50"
                >
                  {pwSaving ? 'Updating...' : 'Update Password'}
                </button>
              </form>
            </div>
          )}
        </section>
      </div>
    </main>
  );
}
