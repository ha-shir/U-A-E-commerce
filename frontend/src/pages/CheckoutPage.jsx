import { useState, useEffect, useMemo } from 'react';
import { Link, useNavigate, useLocation, useSearchParams } from 'react-router-dom';
import { MessageCircle, QrCode, ExternalLink } from 'lucide-react';
import QRCode from 'qrcode';
import { useStore } from '../context/StoreContext';
import { siteConfig } from '../data/siteConfig';
import { apiRequest } from '../services/api';
import { usePageMeta } from '../hooks/usePageMeta';
import { buildPaymentWhatsAppLines, buildProductPreviewWhatsAppMessage, getProductImageUrl, getProductShareUrl, getWhatsAppNumber, resolvePublicUrl } from '../utils/whatsappPayment';

export default function CheckoutPage() {
  usePageMeta('Checkout', 'Complete your bespoke textile order.');
  const navigate = useNavigate();
  const location = useLocation();
  const [searchParams] = useSearchParams();
  const { bag, bagSubtotal, formatPrice, getUnitLabel, user, authLoading, liveSettings } = useStore();

  const buyNowItem = useMemo(() => {
    if (searchParams.get('buyNow') !== '1') return null;
    if (location.state?.buyNowItem?.product) return location.state.buyNowItem;
    try {
      const saved = sessionStorage.getItem('maison_etoffe_buy_now_v1');
      const parsed = saved ? JSON.parse(saved) : null;
      return parsed?.product ? parsed : null;
    } catch {
      return null;
    }
  }, [searchParams, location.state]);

  const checkoutItems = buyNowItem ? [buyNowItem] : bag;
  const checkoutSubtotal = buyNowItem
    ? Number(buyNowItem.product?.price || 0) * Number(buyNowItem.quantity || 1)
    : bagSubtotal;

  useEffect(() => {
    if (!authLoading && !user) {
      navigate('/login?redirect=%2Fcheckout&reason=checkout', {
        replace: true,
        state: {
          from: '/checkout',
          message: 'Please log in to continue with your purchase.',
        },
      });
    }
  }, [authLoading, user, navigate]);

  const defaultAddr = user?.addresses?.find((a) => a.isDefault) || user?.addresses?.[0];

  const [form, setForm] = useState({
    customerName: user?.name || '',
    customerEmail: user?.email || '',
    customerPhone: user?.phone || '',
    line1: defaultAddr?.line1 || '',
    line2: defaultAddr?.line2 || '',
    landmark: defaultAddr?.landmark || '',
    city: defaultAddr?.city || '',
    district: defaultAddr?.district || '',
    state: defaultAddr?.state || '',
    pincode: defaultAddr?.pincode || '',
    couponCode: '',
    notes: '',
  });

  useEffect(() => {
    if (!user) return;
    const addr = user.addresses?.find((a) => a.isDefault) || user.addresses?.[0];
    setForm((prev) => ({
      ...prev,
      customerName: prev.customerName || user.name || '',
      customerEmail: prev.customerEmail || user.email || '',
      customerPhone: prev.customerPhone || user.phone || addr?.phone || '',
      line1: prev.line1 || addr?.line1 || '',
      line2: prev.line2 || addr?.line2 || '',
      landmark: prev.landmark || addr?.landmark || '',
      city: prev.city || addr?.city || '',
      district: prev.district || addr?.district || '',
      state: prev.state || addr?.state || '',
      pincode: prev.pincode || addr?.pincode || '',
    }));
  }, [user]);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');
  const [appliedCoupon, setAppliedCoupon] = useState(null);
  const [couponStatus, setCouponStatus] = useState({ loading: false, error: '' });

  const shippingEnabled = liveSettings?.shippingEnabled !== false;
  const flatShipping = liveSettings?.flatShipping ?? 150;
  const freeAbove = liveSettings?.freeShippingAbove ?? 2500;
  const shipping =
    !shippingEnabled || checkoutSubtotal >= freeAbove || checkoutSubtotal === 0 ? 0 : flatShipping;
  const discount = appliedCoupon
    ? appliedCoupon.type === 'percentage'
      ? Math.round((checkoutSubtotal * appliedCoupon.value) / 100)
      : Math.min(checkoutSubtotal, appliedCoupon.value)
    : 0;
  const estimatedTotal = Math.max(0, checkoutSubtotal - discount + shipping);

  const handleApplyCoupon = async () => {
    const code = form.couponCode.trim().toUpperCase();
    if (!code) return;
    setCouponStatus({ loading: true, error: '' });
    try {
      const data = await apiRequest('/coupons/validate', {
        method: 'POST',
        body: JSON.stringify({ code, subtotal: checkoutSubtotal }),
      });
      setAppliedCoupon(data.coupon);
      setForm((prev) => ({ ...prev, couponCode: data.coupon.code }));
      setCouponStatus({ loading: false, error: '' });
    } catch (err) {
      setAppliedCoupon(null);
      setCouponStatus({ loading: false, error: err.message || 'Invalid coupon code' });
    }
  };

  const whatsappNumber = getWhatsAppNumber(
    liveSettings,
    import.meta.env.VITE_WHATSAPP_NUMBER || siteConfig.whatsapp.number
  );

  const upiId = (liveSettings?.upiId || '').trim();
  const upiQrUrl = resolvePublicUrl(liveSettings?.upiQrImage?.url);
  const upiPayLink = upiId
    ? `upi://pay?pa=${encodeURIComponent(upiId)}&pn=${encodeURIComponent(
      siteConfig.brandName
    )}&am=${estimatedTotal.toFixed(2)}&cu=INR`
    : '';
  const [generatedQrUrl, setGeneratedQrUrl] = useState('');

  useEffect(() => {
    if (upiQrUrl || !upiPayLink) {
      setGeneratedQrUrl('');
      return;
    }
    QRCode.toDataURL(upiPayLink, { width: 220, margin: 2 })
      .then(setGeneratedQrUrl)
      .catch(() => setGeneratedQrUrl(''));
  }, [upiQrUrl, upiPayLink]);

  const validateCheckout = () => {
    if (checkoutItems.length === 0) return 'Your shopping bag is empty.';
    if (!form.customerName.trim() || form.customerName.trim().length < 2) {
      return 'Please enter your full name.';
    }
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(form.customerEmail.trim())) {
      return 'Please enter a valid email address.';
    }
    const digitsPhone = form.customerPhone.replace(/[^0-9]/g, '');
    if (digitsPhone.length < 10 || digitsPhone.length > 15) {
      return 'Please enter a valid phone number (at least 10 digits).';
    }
    if (!/^[0-9]{4,10}$/.test(form.pincode.trim())) {
      return 'Please enter a valid pincode.';
    }
    if (!form.line1.trim() || !form.city.trim() || !form.district.trim() || !form.state.trim()) {
      return 'Please complete your house address, city, district, and state.';
    }
    if (!whatsappNumber) {
      return 'Business WhatsApp number is not configured.';
    }
    return '';
  };

  const buildCustomerDetailsLines = () => [
    'CUSTOMER & DELIVERY DETAILS',
    `• Name: ${form.customerName.trim()}`,
    `• Phone: ${form.customerPhone.trim()}`,
    `• Email: ${form.customerEmail.trim()}`,
    `• House Address: ${form.line1.trim()}${form.line2.trim() ? `, ${form.line2.trim()}` : ''}`,
    ...(form.landmark.trim() ? [`• Landmark: ${form.landmark.trim()}`] : []),
    `• City: ${form.city.trim()}`,
    `• District: ${form.district.trim()}`,
    `• State: ${form.state.trim()}`,
    `• Pincode: ${form.pincode.trim()}`,
  ];

  const buildItemWhatsAppUrl = (item) => {
    const unitLabel = getUnitLabel(item.product.sellingUnit, item.quantity);
    const lineTotal = item.product.price * item.quantity;
    const colorName = item.color?.name || 'Standard';
    const colorHex = item.color?.hex || item.product?.colorHex || '';

    const extraLines = [
      ...(appliedCoupon && discount > 0
        ? [
            `• Coupon Code Applied: ${appliedCoupon.code} (${
              appliedCoupon.type === 'percentage'
                ? `${appliedCoupon.value}% OFF`
                : `₹${appliedCoupon.value} OFF`
            })`,
            `• Coupon Discount: -${formatPrice(discount)}`,
          ]
        : form.couponCode.trim()
          ? [`• Coupon Code: ${form.couponCode.trim().toUpperCase()}`]
          : []),
      `• Shipping: ${shipping === 0 ? 'Complimentary' : formatPrice(shipping)}`,
      `• Final Payable Total: ${formatPrice(estimatedTotal)}`,
      '',
      ...buildCustomerDetailsLines(),
    ];

    const footerLines = buildPaymentWhatsAppLines(
      liveSettings,
      estimatedTotal,
      siteConfig.brandName
    );

    const message = buildProductPreviewWhatsAppMessage({
      product: item.product,
      quantity: item.quantity,
      unitLabel,
      unitPriceFormatted: formatPrice(item.product.price),
      lineTotalFormatted: formatPrice(lineTotal),
      colorName,
      colorHex,
      extraLines,
      footerLines,
    });
    return `https://wa.me/${whatsappNumber}?text=${encodeURIComponent(message)}`;
  };

  const buildAllItemsWhatsAppUrl = (items) => {
    if (!items || items.length === 0) return '#';
    if (items.length === 1) return buildItemWhatsAppUrl(items[0]);

    const seenKeys = new Set();
    const uniqueItems = items.filter((item) => {
      const pid = String(item.product?.id || item.product?._id || item.product?.slug || item.product?.name || '');
      const cname = String(item.color?.name || 'Standard').trim().toLowerCase();
      const key = `${pid}::${cname}`;
      if (seenKeys.has(key)) return false;
      seenKeys.add(key);
      return true;
    });

    if (uniqueItems.length === 1) return buildItemWhatsAppUrl(uniqueItems[0]);

    const itemBlocks = uniqueItems.map((item, idx) => {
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

    const summaryLines = [
      'ORDER SUMMARY',
      `• Subtotal: ${formatPrice(checkoutSubtotal)}`,
      ...(appliedCoupon && discount > 0
        ? [
            `• Coupon Code Applied: ${appliedCoupon.code} (${
              appliedCoupon.type === 'percentage'
                ? `${appliedCoupon.value}% OFF`
                : `₹${appliedCoupon.value} OFF`
            })`,
            `• Coupon Discount: -${formatPrice(discount)}`,
          ]
        : form.couponCode.trim()
          ? [`• Coupon Code: ${form.couponCode.trim().toUpperCase()}`]
          : []),
      `• Shipping: ${shipping === 0 ? 'Complimentary' : formatPrice(shipping)}`,
      `• Final Payable Total: ${formatPrice(estimatedTotal)}`,
    ];

    const customerLines = buildCustomerDetailsLines();

    const footerLines = buildPaymentWhatsAppLines(
      liveSettings,
      estimatedTotal,
      siteConfig.brandName
    );

    const message = [
      `Hi U & A Creations, I'm interested in these ${uniqueItems.length} products:`,
      '',
      itemBlocks.join('\n\n'),
      '',
      ...summaryLines,
      '',
      ...customerLines,
      ...footerLines,
      '',
      'Please share more details.',
    ].join('\n');

    return `https://wa.me/${whatsappNumber}?text=${encodeURIComponent(message)}`;
  };

  const buildAssistanceWhatsAppUrl = (items) => {
    if (!items || items.length === 0) return `https://wa.me/${whatsappNumber}`;

    if (items.length === 1) {
      const item = items[0];
      const unitLabel = getUnitLabel(item.product.sellingUnit, item.quantity);
      const colorName = item.color?.name || 'Standard';
      const colorHex = item.color?.hex || item.product?.colorHex || '';
      const colorDisplay = colorHex ? `${colorName} (${colorHex})` : colorName;
      const shareUrl = getProductShareUrl(item.product, colorName);

      const message = [
        'Hello U & A Creations, I need assistance with this product:',
        '',
        `• Product: ${item.product.name}`,
        ...(item.product.sku ? [`• Product Code (SKU): ${item.product.sku}`] : []),
        `• Color: ${colorDisplay}`,
        `• Quantity: ${item.quantity} ${unitLabel}`,
        `• Price: ${formatPrice(item.product.price)} / ${item.product.sellingUnit || 'meter'}`,
        ...(shareUrl ? ['', '• Product Link:', shareUrl] : []),
        '',
        'Could you please help me with a few questions about this item?',
      ].join('\n');

      return `https://wa.me/${whatsappNumber}?text=${encodeURIComponent(message)}`;
    }

    const itemBlocks = items.map((item, idx) => {
      const unitLabel = getUnitLabel(item.product.sellingUnit, item.quantity);
      const colorName = item.color?.name || 'Standard';
      const colorHex = item.color?.hex || item.product?.colorHex || '';
      const colorDisplay = colorHex ? `${colorName} (${colorHex})` : colorName;
      const shareUrl = getProductShareUrl(item.product, colorName);

      return [
        `${idx + 1}. ${item.product.name}`,
        ...(item.product.sku ? [`• Product Code (SKU): ${item.product.sku}`] : []),
        `• Color: ${colorDisplay}`,
        `• Quantity: ${item.quantity} ${unitLabel}`,
        `• Price: ${formatPrice(item.product.price)} / ${item.product.sellingUnit || 'meter'}`,
        ...(shareUrl ? [`• Product Link: ${shareUrl}`] : []),
      ].join('\n');
    });

    const message = [
      'Hello U & A Creations, I need assistance with these products:',
      '',
      itemBlocks.join('\n\n'),
      '',
      'Could you please help me with a few questions before I place my order?',
    ].join('\n');

    return `https://wa.me/${whatsappNumber}?text=${encodeURIComponent(message)}`;
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    if (!user) {
      navigate('/login?redirect=%2Fcheckout&reason=checkout', {
        state: {
          from: '/checkout',
          message: 'Please log in to continue with your purchase.',
        },
      });
      return;
    }
    if (submitting) return;

    const validationError = validateCheckout();
    if (validationError) {
      setError(validationError);
      return;
    }

    setError('');
    setSubmitting(true);

    // Log WhatsApp booking enquiry so Admin Dashboard & User Orders receive full item details
    const fullAddressText = [
      form.line1.trim(),
      form.line2.trim(),
      form.landmark.trim() ? `Landmark: ${form.landmark.trim()}` : '',
      form.city.trim(),
      form.district.trim(),
      form.state.trim(),
      form.pincode.trim(),
    ]
      .filter(Boolean)
      .join(', ');

    apiRequest('/enquiries/whatsapp', {
      method: 'POST',
      body: JSON.stringify({
        customerName: form.customerName.trim(),
        customerEmail: form.customerEmail.trim(),
        customerPhone: form.customerPhone.trim(),
        location: `${form.city.trim()}, ${form.state.trim()}`,
        shippingAddress: fullAddressText,
        couponCode: appliedCoupon?.code || form.couponCode.trim().toUpperCase() || '',
        discountAmount: discount,
        shippingAmount: shipping,
        totalAmount: estimatedTotal,
        source: 'checkout',
        items: checkoutItems.map((item) => ({
          productId: String(item.product.id || item.product._id || ''),
          productName: item.product.name,
          productSlug: item.product.slug || '',
          sku: item.product.sku || '',
          imageUrl: getProductImageUrl(item.product, item.color),
          quantity: item.quantity,
          unit: item.product.sellingUnit || 'meter',
          colorName: item.color?.name || 'Standard',
          colorHex: item.color?.hex || item.product?.colorHex || '',
          unitPrice: item.product.price,
          lineTotal: item.product.price * item.quantity,
        })),
      }),
    }).catch(() => { });

    const orderUrl = buildAllItemsWhatsAppUrl(checkoutItems);

    const opened = window.open(orderUrl, '_blank', 'noopener,noreferrer');
    if (!opened) {
      window.location.href = orderUrl;
    }

    setTimeout(() => {
      setSubmitting(false);
    }, 3000);
  };

  if (authLoading || !user) {
    return (
      <main className="max-w-2xl mx-auto px-4 py-24 text-center">
        <p className="text-xs uppercase tracking-[0.2em] text-[#282521]/60">
          Verifying session...
        </p>
      </main>
    );
  }

  if (checkoutItems.length === 0) {
    return (
      <main className="max-w-2xl mx-auto px-4 py-24 text-center space-y-4">
        <h1 className="font-serif text-4xl text-[#282521]">Your Bag is Empty</h1>
        <Link
          to="/collections/fabrics"
          className="inline-block px-7 py-3.5 bg-[#282521] text-[#F8F5EF] text-xs uppercase tracking-[0.18em]"
        >
          Explore Collections
        </Link>
      </main>
    );
  }

  return (
    <main className="max-w-[1280px] mx-auto px-4 sm:px-6 lg:px-10 py-12 lg:py-16">
      <div className="mb-10 border-b border-[#282521]/10 pb-6">
        <p className="text-[11px] uppercase tracking-[0.22em] text-[#AD9065] mb-1">Express Checkout</p>
        <h1 className="font-serif text-4xl text-[#282521] font-normal">Complete Your Order</h1>
      </div>

      {error && (
        <div className="mb-6 p-4 bg-red-50 border border-red-200 text-xs text-red-900">{error}</div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-14">
        <form onSubmit={handleSubmit} noValidate className="lg:col-span-7 space-y-6 text-xs">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block uppercase tracking-[0.16em] text-[#282521]/70 mb-1.5">Full Name</label>
              <input
                required
                value={form.customerName}
                onChange={(e) => setForm({ ...form, customerName: e.target.value })}
                className="w-full px-3.5 py-3 bg-transparent border border-[#282521]/20 focus:outline-none focus:border-[#AD9065]"
              />
            </div>
            <div>
              <label className="block uppercase tracking-[0.16em] text-[#282521]/70 mb-1.5">Email</label>
              <input
                required
                type="email"
                value={form.customerEmail}
                onChange={(e) => setForm({ ...form, customerEmail: e.target.value })}
                className="w-full px-3.5 py-3 bg-transparent border border-[#282521]/20 focus:outline-none focus:border-[#AD9065]"
              />
            </div>
            <div>
              <label className="block uppercase tracking-[0.16em] text-[#282521]/70 mb-1.5">Phone</label>
              <input
                required
                type="tel"
                value={form.customerPhone}
                onChange={(e) => setForm({ ...form, customerPhone: e.target.value })}
                className="w-full px-3.5 py-3 bg-transparent border border-[#282521]/20 focus:outline-none focus:border-[#AD9065]"
              />
            </div>
            <div>
              <label className="block uppercase tracking-[0.16em] text-[#282521]/70 mb-1.5">Pincode</label>
              <input
                required
                inputMode="numeric"
                autoComplete="postal-code"
                value={form.pincode}
                onChange={(e) => setForm({ ...form, pincode: e.target.value })}
                className="w-full min-h-[44px] px-3.5 py-3 bg-transparent border border-[#282521]/20 focus:outline-none focus:border-[#AD9065]"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block uppercase tracking-[0.16em] text-[#282521]/70 mb-1.5">House Address</label>
              <input
                required
                value={form.line1}
                onChange={(e) => setForm({ ...form, line1: e.target.value })}
                className="w-full px-3.5 py-3 bg-transparent border border-[#282521]/20 focus:outline-none focus:border-[#AD9065]"
              />
            </div>
            <div>
              <label className="block uppercase tracking-[0.16em] text-[#282521]/70 mb-1.5">
                Landmark <span className="text-[#282521]/45">(Optional)</span>
              </label>
              <input
                placeholder="Near temple, school, junction..."
                value={form.landmark}
                onChange={(e) => setForm({ ...form, landmark: e.target.value })}
                className="w-full px-3.5 py-3 bg-transparent border border-[#282521]/20 focus:outline-none focus:border-[#AD9065]"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div>
              <label className="block uppercase tracking-[0.16em] text-[#282521]/70 mb-1.5">City</label>
              <input
                required
                value={form.city}
                onChange={(e) => setForm({ ...form, city: e.target.value })}
                className="w-full px-3.5 py-3 bg-transparent border border-[#282521]/20 focus:outline-none focus:border-[#AD9065]"
              />
            </div>
            <div>
              <label className="block uppercase tracking-[0.16em] text-[#282521]/70 mb-1.5">District</label>
              <input
                required
                value={form.district}
                onChange={(e) => setForm({ ...form, district: e.target.value })}
                className="w-full px-3.5 py-3 bg-transparent border border-[#282521]/20 focus:outline-none focus:border-[#AD9065]"
              />
            </div>
            <div>
              <label className="block uppercase tracking-[0.16em] text-[#282521]/70 mb-1.5">State</label>
              <input
                required
                value={form.state}
                onChange={(e) => setForm({ ...form, state: e.target.value })}
                className="w-full px-3.5 py-3 bg-transparent border border-[#282521]/20 focus:outline-none focus:border-[#AD9065]"
              />
            </div>
          </div>

          <div>
            <label className="block uppercase tracking-[0.16em] text-[#282521]/70 mb-1.5">Coupon Code</label>
            <div className="flex gap-2">
              <input
                value={form.couponCode}
                onChange={(e) => {
                  setForm({ ...form, couponCode: e.target.value.toUpperCase() });
                  if (appliedCoupon) setAppliedCoupon(null);
                  if (couponStatus.error) setCouponStatus({ loading: false, error: '' });
                }}
                placeholder="Optional"
                className="flex-1 px-3.5 py-3 bg-transparent border border-[#282521]/20 focus:outline-none focus:border-[#AD9065]"
              />
              {appliedCoupon ? (
                <button
                  type="button"
                  onClick={() => {
                    setAppliedCoupon(null);
                    setForm((prev) => ({ ...prev, couponCode: '' }));
                    setCouponStatus({ loading: false, error: '' });
                  }}
                  className="px-4 py-3 border border-[#651728]/40 text-[#651728] text-[11px] uppercase tracking-[0.14em] hover:bg-[#651728] hover:text-white transition-colors"
                >
                  Remove
                </button>
              ) : (
                <button
                  type="button"
                  disabled={!form.couponCode.trim() || couponStatus.loading}
                  onClick={handleApplyCoupon}
                  className="px-5 py-3 bg-[#282521] text-[#FCFAF7] text-[11px] uppercase tracking-[0.14em] hover:bg-[#651728] disabled:opacity-40 transition-colors"
                >
                  {couponStatus.loading ? 'Applying...' : 'Apply'}
                </button>
              )}
            </div>
            {couponStatus.error && (
              <p className="text-[11px] text-red-700 mt-1.5">{couponStatus.error}</p>
            )}
            {appliedCoupon && (
              <p className="text-[11px] text-emerald-800 mt-1.5 font-medium">
                Coupon <strong>{appliedCoupon.code}</strong> applied —{' '}
                {appliedCoupon.type === 'percentage'
                  ? `${appliedCoupon.value}% off`
                  : `₹${appliedCoupon.value} off`}{' '}
                (-{formatPrice(discount)})
              </p>
            )}
          </div>

          <div className="space-y-2.5">
            <button
              type="submit"
              disabled={submitting}
              className="w-full py-4 min-h-[48px] bg-[#292622] text-[#FCFAF7] uppercase tracking-[0.2em] hover:bg-[#651728] active:scale-[0.98] disabled:opacity-50 transition-all flex items-center justify-center gap-2.5"
            >
              <MessageCircle className="w-4 h-4 stroke-[1.6]" />
              <span>
                {submitting
                  ? 'OPENING WHATSAPP...'
                  : `PLACE ORDER VIA WHATSAPP (${formatPrice(estimatedTotal)})`}
              </span>
            </button>
            <p className="text-[11px] text-[#282521]/65 text-center">
              Your order details will be shared directly with our team via WhatsApp for confirmation.
            </p>
          </div>
        </form>

        <aside className="lg:col-span-5 bg-[#E4D7C5]/30 border border-[#282521]/10 p-6 sm:p-8 space-y-5 self-start">
          <h2 className="font-serif text-2xl text-[#282521]">Order Summary</h2>
          <div className="divide-y divide-[#282521]/10">
            {checkoutItems.map((item, idx) => (
              <div key={`${item.product.id || item.product._id}-${item.color?.name || idx}`} className="py-3 flex justify-between gap-3 text-xs">
                <div>
                  <p className="font-serif text-base text-[#282521]">{item.product.name}</p>
                  <p className="text-[#282521]/60">
                    {item.color?.name || 'Standard'} · {item.quantity} {getUnitLabel(item.product.sellingUnit, item.quantity)}
                  </p>
                </div>
                <span className="font-medium">{formatPrice(item.product.price * item.quantity)}</span>
              </div>
            ))}
          </div>

          <div className="border-t border-[#282521]/15 pt-4 space-y-2 text-xs">
            <div className="flex justify-between">
              <span className="text-[#282521]/70">Subtotal</span>
              <span>{formatPrice(checkoutSubtotal)}</span>
            </div>
            {discount > 0 && (
              <div className="flex justify-between text-emerald-800">
                <span>Coupon Discount ({appliedCoupon?.code})</span>
                <span>-{formatPrice(discount)}</span>
              </div>
            )}
            <div className="flex justify-between">
              <span className="text-[#282521]/70">Shipping</span>
              <span>{shipping === 0 ? 'Complimentary' : formatPrice(shipping)}</span>
            </div>
            <div className="flex justify-between pt-2 border-t border-[#282521]/10 text-base font-serif">
              <span>Total</span>
              <span>{formatPrice(estimatedTotal)}</span>
            </div>
          </div>

          {(upiQrUrl || upiId) && (
            <div className="border-t border-[#282521]/15 pt-4 space-y-3">
              <div className="flex items-center gap-2 text-xs uppercase tracking-[0.16em] font-semibold text-[#651728]">
                <QrCode className="w-4 h-4 stroke-[1.6]" />
                <span>Scan &amp; Pay (UPI)</span>
              </div>
              <div className="bg-[#FCFAF7] border border-[#282521]/12 p-4 flex flex-col items-center text-center gap-3">
                {(upiQrUrl || generatedQrUrl) && (
                  <img
                    src={upiQrUrl || generatedQrUrl}
                    alt="UPI Payment QR Scanner"
                    className="w-44 h-44 object-contain bg-white p-2 border border-[#282521]/10"
                  />
                )}
                {upiId && (
                  <p className="text-xs text-[#282521]/80">
                    UPI ID: <span className="font-semibold text-[#111111] select-all">{upiId}</span>
                  </p>
                )}
                {upiPayLink && (
                  <a
                    href={upiPayLink}
                    className="inline-flex items-center gap-1.5 px-4 py-2 bg-[#651728] text-[#FCFAF7] text-[11px] uppercase tracking-[0.14em] font-medium hover:bg-[#48101D] transition-colors"
                  >
                    <span>Pay {formatPrice(estimatedTotal)} via UPI App</span>
                    <ExternalLink className="w-3.5 h-3.5" />
                  </a>
                )}
              </div>
            </div>
          )}

          <a
            href={buildAssistanceWhatsAppUrl(checkoutItems)}
            target="_blank"
            rel="noreferrer"
            className="w-full py-3 border border-[#282521]/25 text-xs uppercase tracking-[0.16em] flex items-center justify-center gap-2 hover:border-[#282521]"
          >
            <MessageCircle className="w-4 h-4 stroke-[1.5]" /> Need Assistance? WhatsApp Desk
          </a>
        </aside>
      </div>
    </main>
  );
}
