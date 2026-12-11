import { useState, useEffect } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { Plus, Trash2, Upload, QrCode, RotateCcw } from 'lucide-react';
import QRCode from 'qrcode';
import { api } from '../services/api';
import { invalidateApiCache } from '../../services/api';
import { useToast } from '../context/ToastContext';

export function InventoryPage() {
  const qc = useQueryClient();
  const { addToast } = useToast();
  const [adjusting, setAdjusting] = useState({ productId: '', deltaQuantity: 0, note: '' });

  const { data } = useQuery({
    queryKey: ['admin-inventory'],
    queryFn: async () => (await api.get('/inventory')).data.data,
  });

  const adjustMutation = useMutation({
    mutationFn: (payload) => api.post('/inventory/adjust', payload),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['admin-inventory'] });
      setAdjusting({ productId: '', deltaQuantity: 0, note: '' });
      addToast('Stock adjusted');
    },
    onError: (err) => addToast(err.response?.data?.message || 'Adjustment failed', 'error'),
  });

  return (
    <div className="space-y-8">
      <div>
        <p className="text-[11px] uppercase tracking-[0.2em] text-[#AD9065]">Stock Control</p>
        <h1 className="font-serif text-3xl text-[#282521]">Inventory & Movements</h1>
      </div>

      <form
        onSubmit={(e) => {
          e.preventDefault();
          adjustMutation.mutate({
            productId: adjusting.productId,
            deltaQuantity: Number(adjusting.deltaQuantity),
            note: adjusting.note,
          });
        }}
        className="bg-[#FFFFFF] border border-[#282521]/10 p-5 grid grid-cols-1 sm:grid-cols-4 gap-4 items-end text-xs"
      >
        <div>
          <label className="block uppercase tracking-[0.14em] mb-1">Product</label>
          <select
            required
            value={adjusting.productId}
            onChange={(e) => setAdjusting({ ...adjusting, productId: e.target.value })}
            className="w-full px-3 py-2 border border-[#282521]/20 bg-white"
          >
            <option value="">Select product</option>
            {(data?.items || []).map((i) => (
              <option key={i.id} value={i.id}>
                {i.name} ({i.availableStock} {i.sellingUnit})
              </option>
            ))}
          </select>
        </div>
        <div>
          <label className="block uppercase tracking-[0.14em] mb-1">Delta (+/-)</label>
          <input
            type="number"
            step="0.05"
            required
            value={adjusting.deltaQuantity}
            onChange={(e) => setAdjusting({ ...adjusting, deltaQuantity: e.target.value })}
            className="w-full px-3 py-2 border border-[#282521]/20"
          />
        </div>
        <div>
          <label className="block uppercase tracking-[0.14em] mb-1">Note</label>
          <input
            value={adjusting.note}
            onChange={(e) => setAdjusting({ ...adjusting, note: e.target.value })}
            placeholder="Restock / Audit correction"
            className="w-full px-3 py-2 border border-[#282521]/20"
          />
        </div>
        <button
          type="submit"
          className="px-5 py-2.5 bg-[#282521] text-[#F8F5EF] uppercase tracking-[0.16em] hover:bg-[#AD9065]"
        >
          Apply Adjustment
        </button>
      </form>

      <div className="bg-[#FFFFFF] border border-[#282521]/10 overflow-x-auto">
        <table className="w-full text-left text-xs">
          <thead>
            <tr className="border-b border-[#282521]/10 text-[10px] uppercase tracking-[0.16em] text-[#282521]/60">
              <th className="py-3 px-4">Product</th>
              <th className="py-3 px-4">SKU</th>
              <th className="py-3 px-4">Current</th>
              <th className="py-3 px-4">Reserved</th>
              <th className="py-3 px-4">Available</th>
              <th className="py-3 px-4">Status</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-[#282521]/8">
            {(data?.items || []).map((item) => (
              <tr key={item.id}>
                <td className="py-3 px-4 font-medium">{item.name}</td>
                <td className="py-3 px-4 text-[#282521]/60">{item.sku}</td>
                <td className="py-3 px-4">
                  {item.currentStock} {item.sellingUnit}
                </td>
                <td className="py-3 px-4">{item.reservedStock}</td>
                <td className="py-3 px-4 font-medium">{item.availableStock}</td>
                <td className="py-3 px-4">
                  {item.isOutOfStock ? (
                    <span className="text-red-700 uppercase text-[10px]">Out of Stock</span>
                  ) : item.isLowStock ? (
                    <span className="text-amber-700 uppercase text-[10px]">Low Stock</span>
                  ) : (
                    <span className="text-emerald-800 uppercase text-[10px]">Healthy</span>
                  )}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}

export function CustomersPage() {
  const qc = useQueryClient();
  const { addToast } = useToast();
  const { data } = useQuery({
    queryKey: ['admin-customers'],
    queryFn: async () => (await api.get('/users/customers')).data.data,
  });

  const statusMutation = useMutation({
    mutationFn: ({ id, status }) => api.patch(`/users/customers/${id}/status`, { status }),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['admin-customers'] });
      addToast('Customer status updated');
    },
  });

  return (
    <div className="space-y-6">
      <div>
        <p className="text-[11px] uppercase tracking-[0.2em] text-[#AD9065]">Directory</p>
        <h1 className="font-serif text-3xl text-[#282521]">Customers</h1>
      </div>

      <div className="bg-[#FFFFFF] border border-[#282521]/10 overflow-x-auto">
        <table className="w-full text-left text-xs">
          <thead>
            <tr className="border-b border-[#282521]/10 text-[10px] uppercase tracking-[0.16em] text-[#282521]/60">
              <th className="py-3 px-4">Name</th>
              <th className="py-3 px-4">Email</th>
              <th className="py-3 px-4">Orders</th>
              <th className="py-3 px-4">Total Spent</th>
              <th className="py-3 px-4">Status</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-[#282521]/8">
            {(data?.customers || []).map((c) => (
              <tr key={c.id}>
                <td className="py-3 px-4 font-medium">{c.name}</td>
                <td className="py-3 px-4">{c.email}</td>
                <td className="py-3 px-4">{c.orderCount}</td>
                <td className="py-3 px-4">₹{c.totalSpent.toLocaleString('en-IN')}</td>
                <td className="py-3 px-4">
                  <select
                    value={c.status}
                    onChange={(e) => statusMutation.mutate({ id: c.id, status: e.target.value })}
                    className="px-2 py-1 border border-[#282521]/20 bg-white text-[11px] uppercase"
                  >
                    <option value="active">Active</option>
                    <option value="suspended">Suspended</option>
                  </select>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}

export function PaymentsPage() {
  const qc = useQueryClient();
  const { addToast } = useToast();
  const [phoneInput, setPhoneInput] = useState('');
  const [upiIdInput, setUpiIdInput] = useState('');
  const [customQrUrl, setCustomQrUrl] = useState('');
  const [customQrPublicId, setCustomQrPublicId] = useState('');
  const [generatedQrDataUrl, setGeneratedQrDataUrl] = useState('');
  const [qrUploading, setQrUploading] = useState(false);

  const { data } = useQuery({
    queryKey: ['admin-payments'],
    queryFn: async () => (await api.get('/payments')).data.data,
  });

  const { data: settingsData } = useQuery({
    queryKey: ['admin-settings'],
    queryFn: async () => (await api.get('/settings')).data.data.settings,
  });

  useEffect(() => {
    if (!settingsData) return;
    const rawPhone = (settingsData.contactPhone || settingsData.whatsappNumber || '').replace(/[^0-9]/g, '');
    const last10 = rawPhone.length >= 10 ? rawPhone.slice(-10) : rawPhone;
    setPhoneInput(last10);
    setUpiIdInput(settingsData.upiId || (last10 ? `${last10}@upi` : ''));
    setCustomQrUrl(settingsData.upiQrImage?.url || '');
    setCustomQrPublicId(settingsData.upiQrImage?.publicId || '');
  }, [settingsData]);

  useEffect(() => {
    const activeUpi = upiIdInput.trim() || (phoneInput.trim() ? `${phoneInput.trim()}@upi` : '');
    if (!activeUpi) {
      setGeneratedQrDataUrl('');
      return;
    }
    const upiUri = `upi://pay?pa=${encodeURIComponent(activeUpi)}&pn=${encodeURIComponent(
      settingsData?.brandName || 'U & A Creations'
    )}&cu=INR`;
    QRCode.toDataURL(upiUri, { width: 220, margin: 2 })
      .then(setGeneratedQrDataUrl)
      .catch(() => setGeneratedQrDataUrl(''));
  }, [upiIdInput, phoneInput, settingsData?.brandName]);

  const saveQrMutation = useMutation({
    mutationFn: (payload) => api.put('/settings', payload),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['admin-settings'] });
      invalidateApiCache('/settings');
      addToast('Payment QR settings saved');
    },
    onError: () => addToast('Failed to save payment QR settings', 'error'),
  });

  const [savingQr, setSavingQr] = useState(false);

  const handleSavePaymentQr = async () => {
    setSavingQr(true);
    try {
      const effectiveUpiId = upiIdInput.trim() || (phoneInput.trim() ? `${phoneInput.trim()}@upi` : '');
      let qrUrl = customQrUrl;
      let qrPublicId = customQrPublicId;

      if (!qrUrl && generatedQrDataUrl) {
        try {
          const blob = await (await fetch(generatedQrDataUrl)).blob();
          const file = new File([blob], 'payment-qr.png', { type: 'image/png' });
          const fd = new FormData();
          fd.append('images', file);
          const res = await api.post('/products/upload', fd, {
            headers: { 'Content-Type': 'multipart/form-data' },
          });
          const uploaded = res.data?.data?.images?.[0];
          if (uploaded?.url) {
            qrUrl = uploaded.url;
            qrPublicId = uploaded.publicId || '';
          }
        } catch {
          // Fall back to saving UPI ID even if QR image upload fails
        }
      }

      const payload = {
        upiId: effectiveUpiId,
        upiQrImage: { url: qrUrl, publicId: qrPublicId },
      };
      if (phoneInput.trim().length === 10) {
        payload.contactPhone = `+91 ${phoneInput.trim()}`;
      }

      await saveQrMutation.mutateAsync(payload);
    } finally {
      setSavingQr(false);
    }
  };

  const handleQrUpload = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setQrUploading(true);
    try {
      const fd = new FormData();
      fd.append('images', file);
      const res = await api.post('/products/upload', fd, {
        headers: { 'Content-Type': 'multipart/form-data' },
      });
      const uploaded = res.data?.data?.images?.[0];
      if (uploaded?.url) {
        setCustomQrUrl(uploaded.url);
        setCustomQrPublicId(uploaded.publicId || '');
        addToast('QR image uploaded — click Save to apply');
      }
    } catch {
      addToast('QR upload failed', 'error');
    } finally {
      setQrUploading(false);
    }
  };

  const refundMutation = useMutation({
    mutationFn: ({ orderId, amount }) =>
      api.post('/refunds', { orderId, amount, reason: 'Admin issued refund' }),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['admin-payments'] });
      addToast('Refund processed');
    },
    onError: (err) => addToast(err.response?.data?.message || 'Refund failed', 'error'),
  });

  return (
    <div className="space-y-6">
      <div>
        <p className="text-[11px] uppercase tracking-[0.2em] text-[#AD9065]">Transactions</p>
        <h1 className="font-serif text-3xl text-[#282521]">Payments &amp; QR Scanner</h1>
      </div>

      {/* Phone-Based & Custom UPI QR Scanner Card */}
      <div className="bg-[#FFFFFF] border border-[#282521]/12 p-5 sm:p-6 grid grid-cols-1 md:grid-cols-12 gap-6 items-center">
        <div className="md:col-span-4 flex flex-col items-center justify-center p-4 bg-[#FDF9F4] border border-[#282521]/10">
          {customQrUrl || generatedQrDataUrl ? (
            <img
              src={customQrUrl || generatedQrDataUrl}
              alt="Payment QR Code"
              className="w-44 h-44 object-contain bg-white p-2 border border-[#282521]/10"
            />
          ) : (
            <div className="w-44 h-44 flex flex-col items-center justify-center text-[#282521]/40 border border-dashed border-[#282521]/20">
              <QrCode className="w-8 h-8 mb-2" />
              <span className="text-[11px]">Enter Phone or UPI ID</span>
            </div>
          )}
          <p className="text-[11px] text-[#282521]/70 mt-2.5">
            {customQrUrl ? 'Custom Uploaded QR' : 'Auto-Generated Phone / UPI QR'}
          </p>
        </div>

        <div className="md:col-span-8 space-y-4 text-xs">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block uppercase tracking-[0.14em] mb-1">
                Payment Phone Number
              </label>
              <input
                placeholder="10-digit mobile number"
                value={phoneInput}
                onChange={(e) => {
                  const digits = e.target.value.replace(/[^0-9]/g, '').slice(0, 10);
                  setPhoneInput(digits);
                  if (!upiIdInput || upiIdInput.endsWith('@upi')) {
                    setUpiIdInput(digits ? `${digits}@upi` : '');
                    setCustomQrUrl('');
                    setCustomQrPublicId('');
                  }
                }}
                className="w-full px-3 py-2 border border-[#282521]/20"
              />
            </div>
            <div>
              <label className="block uppercase tracking-[0.14em] mb-1">
                UPI ID (linked to Phone)
              </label>
              <input
                placeholder="e.g. 9876543210@upi or name@okaxis"
                value={upiIdInput}
                onChange={(e) => setUpiIdInput(e.target.value)}
                className="w-full px-3 py-2 border border-[#282521]/20"
              />
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-3 pt-1">
            <label className="inline-flex items-center gap-1.5 px-4 py-2 border border-[#282521]/25 bg-[#F8F5EF] cursor-pointer hover:bg-[#282521] hover:text-white transition-colors">
              <Upload className="w-3.5 h-3.5" />
              <span>{qrUploading ? 'Uploading...' : 'Change / Upload QR Image'}</span>
              <input type="file" accept="image/*" onChange={handleQrUpload} className="hidden" />
            </label>

            {customQrUrl && (
              <button
                type="button"
                onClick={() => {
                  setCustomQrUrl('');
                  setCustomQrPublicId('');
                }}
                className="inline-flex items-center gap-1.5 px-4 py-2 border border-[#282521]/20 text-[#282521]/75 hover:text-[#651728]"
              >
                <RotateCcw className="w-3.5 h-3.5" />
                <span>Use Phone-Generated QR</span>
              </button>
            )}

            <button
              type="button"
              disabled={savingQr || saveQrMutation.isPending}
              onClick={handleSavePaymentQr}
              className="px-5 py-2 bg-[#651728] text-[#FCFAF7] uppercase tracking-[0.14em] font-medium hover:bg-[#48101D] transition-colors disabled:opacity-50"
            >
              {savingQr || saveQrMutation.isPending ? 'Saving...' : 'Save Payment QR'}
            </button>
          </div>
        </div>
      </div>

      <div className="bg-[#FFFFFF] border border-[#282521]/10 overflow-x-auto">
        <table className="w-full text-left text-xs">
          <thead>
            <tr className="border-b border-[#282521]/10 text-[10px] uppercase tracking-[0.16em] text-[#282521]/60">
              <th className="py-3 px-4">Order #</th>
              <th className="py-3 px-4">Provider</th>
              <th className="py-3 px-4">Amount</th>
              <th className="py-3 px-4">Status</th>
              <th className="py-3 px-4 text-right">Action</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-[#282521]/8">
            {(data?.payments || []).map((p) => (
              <tr key={p._id}>
                <td className="py-3 px-4 font-medium">{p.order?.orderNumber || '—'}</td>
                <td className="py-3 px-4 uppercase">{p.provider}</td>
                <td className="py-3 px-4">₹{p.amount.toLocaleString('en-IN')}</td>
                <td className="py-3 px-4 uppercase text-[10px]">{p.status}</td>
                <td className="py-3 px-4 text-right">
                  {p.status === 'captured' && p.order && (
                    <button
                      type="button"
                      onClick={() => {
                        if (window.confirm(`Issue full refund for ${p.order.orderNumber}?`)) {
                          refundMutation.mutate({ orderId: p.order._id, amount: p.amount });
                        }
                      }}
                      className="px-3 py-1 border border-[#282521]/25 text-[10px] uppercase tracking-[0.12em] hover:bg-[#282521] hover:text-white"
                    >
                      Refund
                    </button>
                  )}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}

export function CouponsPage() {
  const qc = useQueryClient();
  const { addToast } = useToast();
  const [code, setCode] = useState('');
  const [type, setType] = useState('percentage');
  const [value, setValue] = useState(10);

  const { data } = useQuery({
    queryKey: ['admin-coupons'],
    queryFn: async () => (await api.get('/coupons')).data.data,
  });

  const createMutation = useMutation({
    mutationFn: (payload) => api.post('/coupons', payload),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['admin-coupons'] });
      setCode('');
      addToast('Coupon created');
    },
    onError: (err) => addToast(err.response?.data?.message || 'Error creating coupon', 'error'),
  });

  const deleteMutation = useMutation({
    mutationFn: (id) => api.delete(`/coupons/${id}`),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['admin-coupons'] });
      addToast('Coupon deleted');
    },
  });

  return (
    <div className="space-y-8">
      <div>
        <p className="text-[11px] uppercase tracking-[0.2em] text-[#AD9065]">Promotions</p>
        <h1 className="font-serif text-3xl text-[#282521]">Coupons & Discounts</h1>
      </div>

      <form
        onSubmit={(e) => {
          e.preventDefault();
          createMutation.mutate({
            code,
            type,
            value: Number(value),
            validFrom: new Date().toISOString(),
            validUntil: new Date(Date.now() + 30 * 86400000).toISOString(),
          });
        }}
        className="bg-[#FFFFFF] border border-[#282521]/10 p-5 grid grid-cols-1 sm:grid-cols-4 gap-4 items-end text-xs"
      >
        <div>
          <label className="block uppercase tracking-[0.14em] mb-1">Code</label>
          <input
            required
            value={code}
            onChange={(e) => setCode(e.target.value.toUpperCase())}
            placeholder="ATELIER10"
            className="w-full px-3 py-2 border border-[#282521]/20"
          />
        </div>
        <div>
          <label className="block uppercase tracking-[0.14em] mb-1">Type</label>
          <select
            value={type}
            onChange={(e) => setType(e.target.value)}
            className="w-full px-3 py-2 border border-[#282521]/20 bg-white"
          >
            <option value="percentage">Percentage (%)</option>
            <option value="fixed">Fixed (₹)</option>
          </select>
        </div>
        <div>
          <label className="block uppercase tracking-[0.14em] mb-1">Value</label>
          <input
            type="number"
            required
            value={value}
            onChange={(e) => setValue(e.target.value)}
            className="w-full px-3 py-2 border border-[#282521]/20"
          />
        </div>
        <button
          type="submit"
          className="inline-flex items-center justify-center gap-2 px-5 py-2.5 bg-[#282521] text-[#F8F5EF] uppercase tracking-[0.16em] hover:bg-[#AD9065]"
        >
          <Plus className="w-4 h-4" /> Create Coupon
        </button>
      </form>

      <div className="bg-[#FFFFFF] border border-[#282521]/10 overflow-x-auto">
        <table className="w-full text-left text-xs">
          <thead>
            <tr className="border-b border-[#282521]/10 text-[10px] uppercase tracking-[0.16em] text-[#282521]/60">
              <th className="py-3 px-4">Code</th>
              <th className="py-3 px-4">Discount</th>
              <th className="py-3 px-4">Used</th>
              <th className="py-3 px-4">Status</th>
              <th className="py-3 px-4 text-right">Action</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-[#282521]/8">
            {(data?.coupons || []).map((c) => (
              <tr key={c._id}>
                <td className="py-3 px-4 font-medium">{c.code}</td>
                <td className="py-3 px-4">
                  {c.type === 'percentage' ? `${c.value}%` : `₹${c.value}`}
                </td>
                <td className="py-3 px-4">
                  {c.usedCount} / {c.usageLimit || '∞'}
                </td>
                <td className="py-3 px-4">{c.isActive ? 'Active' : 'Inactive'}</td>
                <td className="py-3 px-4 text-right">
                  <button
                    type="button"
                    onClick={() => deleteMutation.mutate(c._id)}
                    className="p-1.5 text-[#282521]/60 hover:text-red-700"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}

export function ShippingPage() {
  const qc = useQueryClient();
  const { addToast } = useToast();
  const [name, setName] = useState('');
  const [states, setStates] = useState('');
  const [flatRate, setFlatRate] = useState(150);

  const { data } = useQuery({
    queryKey: ['admin-shipping'],
    queryFn: async () => (await api.get('/shipping/zones')).data.data,
  });

  const createMutation = useMutation({
    mutationFn: (payload) => api.post('/shipping/zones', payload),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['admin-shipping'] });
      setName('');
      setStates('');
      addToast('Shipping zone saved');
    },
  });

  const deleteMutation = useMutation({
    mutationFn: (id) => api.delete(`/shipping/zones/${id}`),
    onSuccess: () => qc.invalidateQueries({ queryKey: ['admin-shipping'] }),
  });

  return (
    <div className="space-y-8">
      <div>
        <p className="text-[11px] uppercase tracking-[0.2em] text-[#AD9065]">Logistics</p>
        <h1 className="font-serif text-3xl text-[#282521]">Shipping Zones</h1>
      </div>

      <form
        onSubmit={(e) => {
          e.preventDefault();
          createMutation.mutate({
            name,
            states: states.split(',').map((s) => s.trim()).filter(Boolean),
            flatRateMinor: Number(flatRate) * 100,
          });
        }}
        className="bg-[#FFFFFF] border border-[#282521]/10 p-5 grid grid-cols-1 sm:grid-cols-4 gap-4 items-end text-xs"
      >
        <div>
          <label className="block uppercase tracking-[0.14em] mb-1">Zone Name</label>
          <input
            required
            value={name}
            onChange={(e) => setName(e.target.value)}
            placeholder="Metro India"
            className="w-full px-3 py-2 border border-[#282521]/20"
          />
        </div>
        <div>
          <label className="block uppercase tracking-[0.14em] mb-1">States (comma separated)</label>
          <input
            value={states}
            onChange={(e) => setStates(e.target.value)}
            placeholder="Maharashtra, Delhi"
            className="w-full px-3 py-2 border border-[#282521]/20"
          />
        </div>
        <div>
          <label className="block uppercase tracking-[0.14em] mb-1">Flat Rate (₹)</label>
          <input
            type="number"
            required
            value={flatRate}
            onChange={(e) => setFlatRate(e.target.value)}
            className="w-full px-3 py-2 border border-[#282521]/20"
          />
        </div>
        <button
          type="submit"
          className="px-5 py-2.5 bg-[#282521] text-[#F8F5EF] uppercase tracking-[0.16em] hover:bg-[#AD9065]"
        >
          Add Zone
        </button>
      </form>

      <div className="bg-[#FFFFFF] border border-[#282521]/10 overflow-x-auto">
        <table className="w-full text-left text-xs">
          <thead>
            <tr className="border-b border-[#282521]/10 text-[10px] uppercase tracking-[0.16em] text-[#282521]/60">
              <th className="py-3 px-4">Zone</th>
              <th className="py-3 px-4">States</th>
              <th className="py-3 px-4">Flat Rate</th>
              <th className="py-3 px-4 text-right">Action</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-[#282521]/8">
            {(data?.zones || []).map((z) => (
              <tr key={z._id}>
                <td className="py-3 px-4 font-medium">{z.name}</td>
                <td className="py-3 px-4">{z.states?.join(', ') || 'All'}</td>
                <td className="py-3 px-4">₹{(z.flatRateMinor / 100).toFixed(0)}</td>
                <td className="py-3 px-4 text-right">
                  <button
                    type="button"
                    onClick={() => deleteMutation.mutate(z._id)}
                    className="p-1.5 text-[#282521]/60 hover:text-red-700"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
