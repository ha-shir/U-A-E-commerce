import { useState, useEffect } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { MessageCircle, QrCode, ExternalLink } from 'lucide-react';
import QRCode from 'qrcode';
import { useStore } from '../context/StoreContext';
import { siteConfig } from '../data/siteConfig';
import { apiRequest } from '../services/api';
import { usePageMeta } from '../hooks/usePageMeta';
import { buildPaymentWhatsAppLines, resolvePublicUrl } from '../utils/whatsappPayment';

export default function CheckoutPage() {
  usePageMeta('Checkout', 'Complete your bespoke textile order.');
  const navigate = useNavigate();
  const { bag, bagSubtotal, formatPrice, getUnitLabel, user, authLoading, liveSettings } = useStore();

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
    city: defaultAddr?.city || '',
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
      city: prev.city || addr?.city || '',
      state: prev.state || addr?.state || '',
      pincode: prev.pincode || addr?.pincode || '',
    }));
  }, [user]);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');

  const shippingEnabled = liveSettings?.shippingEnabled !== false;
  const flatShipping = liveSettings?.flatShipping ?? 150;
  const freeAbove = liveSettings?.freeShippingAbove ?? 2500;
  const shipping =
    !shippingEnabled || bagSubtotal >= freeAbove || bagSubtotal === 0 ? 0 : flatShipping;
  const discount = 0;
  const estimatedTotal = Math.max(0, bagSubtotal - discount + shipping);

  const rawWhatsapp =
    import.meta.env.VITE_WHATSAPP_NUMBER ||
    liveSettings?.whatsappNumber ||
    siteConfig.whatsapp.number ||
    '';
  const whatsappNumber = rawWhatsapp.replace(/[^0-9]/g, '');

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
    if (bag.length === 0) return 'Your shopping bag is empty.';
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
    if (!form.line1.trim() || !form.city.trim() || !form.state.trim()) {
      return 'Please complete your street address, city, and state.';
    }
    if (!whatsappNumber) {
      return 'Business WhatsApp number is not configured.';
    }
    return '';
  };

  const buildWhatsAppMessage = () => {
    const productLines = bag.map((item, idx) => {
      const unitLabel = getUnitLabel(item.product.sellingUnit, item.quantity);
      const lineTotal = item.product.price * item.quantity;
      const colorName = item.color?.name || 'Standard';
      return `${idx + 1}. ${item.product.name}\n   Shade / Variant: ${colorName}\n   Quantity: ${item.quantity} ${unitLabel}\n   Unit Price: ${formatPrice(
        item.product.price
      )} / ${item.product.sellingUnit}\n   Item Total: ${formatPrice(lineTotal)}`;
    });

    const lines = [
      `NEW ORDER ENQUIRY — ${siteConfig.brandName}`,
      '',
      'CUSTOMER DETAILS',
      `Full Name: ${form.customerName.trim()}`,
      `Email: ${form.customerEmail.trim()}`,
      `Phone: ${form.customerPhone.trim()}`,
      `Address: ${form.line1.trim()}${form.line2.trim() ? `, ${form.line2.trim()}` : ''}`,
      `City: ${form.city.trim()}`,
      `State: ${form.state.trim()}`,
      `Pincode: ${form.pincode.trim()}`,
      `Order Method: WhatsApp Order Confirmation`,
      ...(form.couponCode.trim() ? [`Coupon Code: ${form.couponCode.trim()}`] : []),
      '',
      'ORDER ITEMS',
      ...productLines,
      '',
      'ORDER SUMMARY',
      `Subtotal: ${formatPrice(bagSubtotal)}`,
      ...(discount > 0 ? [`Coupon Discount: -${formatPrice(discount)}`] : []),
      `Shipping: ${shipping === 0 ? 'Complimentary' : formatPrice(shipping)}`,
      `Final Payable Amount: ${formatPrice(estimatedTotal)}`,
      ...buildPaymentWhatsAppLines(liveSettings, estimatedTotal, siteConfig.brandName),
    ];

    return lines.join('\n');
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

    // Log WhatsApp booking enquiry so Admin Dashboard receives an instant notification
    apiRequest('/enquiries/whatsapp', {
      method: 'POST',
      body: JSON.stringify({
        customerName: form.customerName.trim(),
        customerEmail: form.customerEmail.trim(),
        customerPhone: form.customerPhone.trim(),
        location: `${form.city.trim()}, ${form.state.trim()}`,
        totalAmount: estimatedTotal,
        source: 'checkout',
        items: bag.map((item) => ({
          productId: String(item.product.id || item.product._id || ''),
          productName: item.product.name,
          quantity: item.quantity,
          unit: item.product.sellingUnit || 'meter',
          colorName: item.color?.name || 'Standard',
          lineTotal: item.product.price * item.quantity,
        })),
      }),
    }).catch(() => {});

    const encodedMessage = encodeURIComponent(buildWhatsAppMessage());
    const whatsappUrl = `https://wa.me/${whatsappNumber}?text=${encodedMessage}`;

    const opened = window.open(whatsappUrl, '_blank', 'noopener,noreferrer');
    if (!opened) {
      window.location.href = whatsappUrl;
    }

    setTimeout(() => {
      setSubmitting(false);
    }, 1500);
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

  if (bag.length === 0) {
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

          <div>
            <label className="block uppercase tracking-[0.16em] text-[#282521]/70 mb-1.5">Street Address</label>
            <input
              required
              value={form.line1}
              onChange={(e) => setForm({ ...form, line1: e.target.value })}
              className="w-full px-3.5 py-3 bg-transparent border border-[#282521]/20 focus:outline-none focus:border-[#AD9065]"
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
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
            <input
              value={form.couponCode}
              onChange={(e) => setForm({ ...form, couponCode: e.target.value.toUpperCase() })}
              placeholder="Optional"
              className="w-full px-3.5 py-3 bg-transparent border border-[#282521]/20 focus:outline-none focus:border-[#AD9065]"
            />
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
            {bag.map((item) => (
              <div key={`${item.product.id}-${item.color.name}`} className="py-3 flex justify-between gap-3 text-xs">
                <div>
                  <p className="font-serif text-base text-[#282521]">{item.product.name}</p>
                  <p className="text-[#282521]/60">
                    {item.color.name} · {item.quantity} {getUnitLabel(item.product.sellingUnit, item.quantity)}
                  </p>
                </div>
                <span className="font-medium">{formatPrice(item.product.price * item.quantity)}</span>
              </div>
            ))}
          </div>

          <div className="border-t border-[#282521]/15 pt-4 space-y-2 text-xs">
            <div className="flex justify-between">
              <span className="text-[#282521]/70">Subtotal</span>
              <span>{formatPrice(bagSubtotal)}</span>
            </div>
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
            href={`https://wa.me/${whatsappNumber}`}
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
