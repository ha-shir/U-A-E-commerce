import { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { Plus, Trash2 } from 'lucide-react';
import { api } from '../services/api';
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
  const [removingCustomer, setRemovingCustomer] = useState(null);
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

  const deleteCustomerMutation = useMutation({
    mutationFn: (id) => api.delete(`/users/customers/${encodeURIComponent(id)}`),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['admin-customers'] });
      setRemovingCustomer(null);
      addToast('Customer removed');
    },
    onError: (err) => {
      addToast(err?.response?.data?.error?.message || err?.response?.data?.message || 'Failed to remove customer', 'error');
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
              <th className="py-3 px-4">WhatsApp / Phone</th>
              <th className="py-3 px-4">Orders</th>
              <th className="py-3 px-4">Total Spent</th>
              <th className="py-3 px-4">Status</th>
              <th className="py-3 px-4 text-right">Action</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-[#282521]/8">
            {(data?.customers || []).length === 0 ? (
              <tr>
                <td colSpan={7} className="py-10 text-center text-[#282521]/50">
                  No customers found.
                </td>
              </tr>
            ) : (
              (data?.customers || []).map((c) => {
                const displayPhone = c.whatsappNumber || c.phone || '';
                const waDigits = String(displayPhone).replace(/[^0-9]/g, '');
                const waLinkDigits = waDigits.length === 10 ? `91${waDigits}` : waDigits;
                return (
                  <tr key={c.id}>
                    <td className="py-3 px-4 font-medium">{c.name}</td>
                    <td className="py-3 px-4">{c.email}</td>
                    <td className="py-3 px-4 whitespace-nowrap">
                      {displayPhone ? (
                        waLinkDigits ? (
                          <a
                            href={`https://wa.me/${waLinkDigits}`}
                            target="_blank"
                            rel="noreferrer"
                            className="text-[#651728] hover:underline font-medium"
                          >
                            {displayPhone}
                          </a>
                        ) : (
                          displayPhone
                        )
                      ) : (
                        <span className="text-[#282521]/40">—</span>
                      )}
                    </td>
                    <td className="py-3 px-4">{c.orderCount}</td>
                    <td className="py-3 px-4">₹{c.totalSpent.toLocaleString('en-IN')}</td>
                    <td className="py-3 px-4">
                      {c.isGuest ? (
                        <span className="px-2 py-1 bg-[#F5EFE6] border border-[#B89A68]/40 text-[#651728] text-[10px] uppercase tracking-[0.12em]">
                          WhatsApp Guest
                        </span>
                      ) : (
                        <select
                          value={c.status}
                          onChange={(e) => statusMutation.mutate({ id: c.id, status: e.target.value })}
                          className="px-2 py-1 border border-[#282521]/20 bg-white text-[11px] uppercase"
                        >
                          <option value="active">Active</option>
                          <option value="suspended">Suspended</option>
                        </select>
                      )}
                    </td>
                    <td className="py-3 px-4 text-right">
                      <button
                        type="button"
                        onClick={() => setRemovingCustomer(c)}
                        className="inline-flex items-center gap-1 px-2.5 py-1.5 border border-red-300 text-[10px] uppercase tracking-[0.1em] text-red-700 hover:bg-red-700 hover:text-white transition-colors cursor-pointer whitespace-nowrap"
                      >
                        <Trash2 className="w-3 h-3" />
                        <span>Remove this customer</span>
                      </button>
                    </td>
                  </tr>
                );
              })
            )}
          </tbody>
        </table>
      </div>

      {removingCustomer && (
        <div className="fixed inset-0 z-50 bg-[#282521]/50 backdrop-blur-[2px] flex items-center justify-center p-4">
          <div className="bg-[#FFFFFF] border border-[#282521]/15 w-full max-w-md p-6 space-y-5 shadow-2xl">
            <div className="space-y-2">
              <p className="text-[10px] uppercase tracking-[0.18em] text-[#651728] font-semibold">
                {removingCustomer.name} · {removingCustomer.email}
              </p>
              <h2 className="font-serif text-xl text-[#282521]">
                Are you sure you want to remove this customer?
              </h2>
            </div>
            <div className="flex items-center justify-end gap-3 pt-2">
              <button
                type="button"
                onClick={() => setRemovingCustomer(null)}
                disabled={deleteCustomerMutation.isPending}
                className="px-4 py-2 border border-[#282521]/20 text-xs uppercase tracking-[0.14em] text-[#282521] hover:bg-[#F5EFE6] cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={() => deleteCustomerMutation.mutate(removingCustomer.id)}
                disabled={deleteCustomerMutation.isPending}
                className="px-5 py-2 bg-red-700 text-[#FCFAF7] text-xs uppercase tracking-[0.14em] font-medium hover:bg-red-800 disabled:opacity-50 cursor-pointer"
              >
                {deleteCustomerMutation.isPending ? 'Removing...' : 'Confirm Remove'}
              </button>
            </div>
          </div>
        </div>
      )}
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
