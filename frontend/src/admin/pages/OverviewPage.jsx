import { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { Bell, ArrowRight, HandHeart, RotateCcw } from 'lucide-react';
import { api } from '../services/api';
import { invalidateApiCache } from '../../services/api';
import { useToast } from '../context/ToastContext';

export default function OverviewPage() {
  const qc = useQueryClient();
  const { addToast } = useToast();
  const [confirmClearCharity, setConfirmClearCharity] = useState(false);
  const [lastCollectedInput, setLastCollectedInput] = useState('');

  const { data: charityData } = useQuery({
    queryKey: ['admin-charity-stats'],
    queryFn: async () => {
      const res = await api.get('/charity/stats');
      return res.data.data.stats;
    },
    refetchInterval: 15000,
  });

  useEffect(() => {
    if (charityData && lastCollectedInput === '') {
      setLastCollectedInput(String(charityData.lastCollectedAmount ?? 0));
    }
  }, [charityData]);

  const clearCharityMutation = useMutation({
    mutationFn: () => api.post('/admin/charity/clear'),
    onSuccess: (res) => {
      const nextStats = res?.data?.data?.stats;
      if (nextStats) {
        setLastCollectedInput(String(nextStats.lastCollectedAmount ?? 0));
      }
      setConfirmClearCharity(false);
      invalidateApiCache('/charity/stats');
      invalidateApiCache('/settings');
      qc.invalidateQueries({ queryKey: ['admin-charity-stats'] });
      qc.invalidateQueries({ queryKey: ['admin-settings'] });
      addToast('Charity fund cleared to ₹0');
    },
    onError: (err) => {
      addToast(err?.response?.data?.error?.message || 'Failed to clear charity fund', 'error');
    },
  });

  const saveLastCollectedMutation = useMutation({
    mutationFn: (amount) => api.put('/admin/charity/last-collected', { amount }),
    onSuccess: (res) => {
      const nextStats = res?.data?.data?.stats;
      if (nextStats) {
        setLastCollectedInput(String(nextStats.lastCollectedAmount ?? 0));
      }
      invalidateApiCache('/charity/stats');
      invalidateApiCache('/settings');
      qc.invalidateQueries({ queryKey: ['admin-charity-stats'] });
      qc.invalidateQueries({ queryKey: ['admin-settings'] });
      addToast('Last collected charity amount updated');
    },
    onError: (err) => {
      addToast(err?.response?.data?.error?.message || 'Failed to update amount', 'error');
    },
  });
  const { data, isLoading } = useQuery({
    queryKey: ['admin-analytics'],
    queryFn: async () => {
      const res = await api.get('/admin/analytics');
      return res.data.data;
    },
    refetchInterval: 15000,
  });

  const { data: enquiryData } = useQuery({
    queryKey: ['admin-enquiries'],
    queryFn: async () => {
      const res = await api.get('/admin/enquiries');
      return res.data.data;
    },
    refetchInterval: 15000,
  });

  const unreadEnquiries = enquiryData?.unreadCount || 0;

  const kpis = data?.kpis || {};

  const kpiCards = [
    { label: 'Collected Revenue', value: `₹${(kpis.collectedRevenue || 0).toLocaleString('en-IN')}` },
    { label: 'Unpaid / COD Pending', value: `₹${(kpis.unpaidOrdersAmount || 0).toLocaleString('en-IN')}` },
    { label: 'Refunded Amount', value: `₹${(kpis.refundedAmount || 0).toLocaleString('en-IN')}` },
    { label: 'Total Orders', value: kpis.totalOrders || 0 },
    { label: 'Completed Orders', value: kpis.completedOrders || 0 },
    { label: 'Pending Orders', value: kpis.pendingOrders || 0 },
    { label: 'Active Products', value: `${kpis.activeProducts || 0} / ${kpis.totalProducts || 0}` },
    { label: 'Low / Out of Stock', value: `${kpis.lowStockCount || 0} / ${kpis.outOfStockCount || 0}` },
  ];

  return (
    <div className="space-y-8">
      <div>
        <p className="text-[11px] uppercase tracking-[0.2em] text-[#AD9065]">Real-Time Telemetry</p>
        <h1 className="font-serif text-3xl text-[#282521]">Atelier Overview</h1>
      </div>

      {/* New WhatsApp Message Notification Banner */}
      {unreadEnquiries > 0 && (
        <div className="bg-[#FDF9F4] border border-[#651728]/30 px-5 py-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="flex items-center gap-3 text-xs">
            <span className="w-8 h-8 rounded-full bg-[#651728] text-[#FCFAF7] flex items-center justify-center shrink-0">
              <Bell className="w-4 h-4" />
            </span>
            <div>
              <p className="font-semibold text-[#651728]">
                {unreadEnquiries} New WhatsApp Booking Message{unreadEnquiries > 1 ? 's' : ''}
              </p>
              <p className="text-[#282521]/70">
                A customer has placed a WhatsApp product enquiry. Open Orders to review and update status.
              </p>
            </div>
          </div>
          <Link
            to="/admin/orders"
            className="inline-flex items-center gap-1.5 px-4 py-2 bg-[#651728] text-[#FCFAF7] text-[11px] uppercase tracking-[0.14em] font-medium hover:bg-[#48101D] transition-colors self-start sm:self-center shrink-0"
          >
            <span>View in Orders</span>
            <ArrowRight className="w-3.5 h-3.5" />
          </Link>
        </div>
      )}

      {isLoading ? (
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
          {Array.from({ length: 8 }).map((_, i) => (
            <div key={i} className="h-24 bg-[#FFFFFF] border border-[#282521]/10 animate-pulse" />
          ))}
        </div>
      ) : (
        <>
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
            {kpiCards.map((c) => (
              <div key={c.label} className="bg-[#FFFFFF] border border-[#282521]/10 p-5">
                <p className="text-[10px] uppercase tracking-[0.18em] text-[#282521]/60 mb-2">
                  {c.label}
                </p>
                <p className="font-serif text-2xl sm:text-3xl text-[#282521]">{c.value}</p>
              </div>
            ))}
          </div>

          <div className="bg-[#FFFFFF] border border-[#282521]/10 p-6 space-y-5">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-[#282521]/10 pb-4">
              <div className="flex items-center gap-3">
                <span className="w-10 h-10 bg-[#F5EFE6] border border-[#B89A68]/40 text-[#651728] flex items-center justify-center shrink-0">
                  <HandHeart className="w-5 h-5 stroke-[1.6]" />
                </span>
                <div>
                  <p className="text-[10px] uppercase tracking-[0.18em] text-[#AD9065] font-semibold">
                    Charity Initiative (₹10 / Order)
                  </p>
                  <h2 className="font-serif text-xl text-[#282521]">Charity Fund Management</h2>
                </div>
              </div>

              {!confirmClearCharity ? (
                <button
                  type="button"
                  onClick={() => setConfirmClearCharity(true)}
                  disabled={clearCharityMutation.isPending}
                  className="inline-flex items-center gap-2 px-4 py-2.5 border border-[#651728] text-[#651728] text-[11px] uppercase tracking-[0.14em] font-medium hover:bg-[#651728] hover:text-[#FCFAF7] transition-colors cursor-pointer self-start sm:self-center"
                >
                  <RotateCcw className="w-3.5 h-3.5" />
                  <span>Clear Charity Fund</span>
                </button>
              ) : (
                <div className="flex items-center gap-2 self-start sm:self-center">
                  <span className="text-xs text-[#651728] font-medium">Reset frontend fund to ₹0?</span>
                  <button
                    type="button"
                    onClick={() => clearCharityMutation.mutate()}
                    disabled={clearCharityMutation.isPending}
                    className="px-3.5 py-2 bg-[#651728] text-[#FCFAF7] text-[11px] uppercase tracking-[0.14em] font-medium hover:bg-[#48101D] disabled:opacity-50 cursor-pointer"
                  >
                    {clearCharityMutation.isPending ? 'Clearing...' : 'Confirm Clear'}
                  </button>
                  <button
                    type="button"
                    onClick={() => setConfirmClearCharity(false)}
                    className="px-3 py-2 border border-[#282521]/20 text-[11px] uppercase tracking-[0.14em] text-[#282521] hover:bg-[#F5EFE6] cursor-pointer"
                  >
                    Cancel
                  </button>
                </div>
              )}
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-6 items-end">
              <div className="bg-[#FDFBF7] border border-[#282521]/10 p-4 space-y-1">
                <p className="text-[10px] uppercase tracking-[0.16em] text-[#282521]/60">
                  Current Collected Fund (Live on Website)
                </p>
                <p className="font-serif text-3xl text-[#651728]">
                  ₹{(charityData?.totalCharityAmount || 0).toLocaleString('en-IN')}
                </p>
                <p className="text-[11px] text-[#282521]/65">
                  {charityData?.totalOrders || 0} eligible orders since{' '}
                  {charityData?.lastClearedAt
                    ? `last clear (${new Date(charityData.lastClearedAt).toLocaleDateString('en-IN')})`
                    : 'launch'}
                </p>
              </div>

              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  saveLastCollectedMutation.mutate(Number(lastCollectedInput || 0));
                }}
                className="bg-[#FDFBF7] border border-[#282521]/10 p-4 space-y-2.5"
              >
                <label className="block text-[10px] uppercase tracking-[0.16em] text-[#282521]/70">
                  Last Time Collected Amount (₹)
                </label>
                <div className="flex gap-2">
                  <input
                    type="number"
                    min="0"
                    step="1"
                    value={lastCollectedInput}
                    onChange={(e) => setLastCollectedInput(e.target.value)}
                    placeholder="e.g. 1500"
                    className="flex-1 px-3 py-2 text-sm border border-[#282521]/20 bg-white focus:outline-none focus:border-[#651728]"
                  />
                  <button
                    type="submit"
                    disabled={saveLastCollectedMutation.isPending}
                    className="px-5 py-2 bg-[#282521] text-[#FCFAF7] text-[11px] uppercase tracking-[0.16em] hover:bg-[#651728] disabled:opacity-50 transition-colors cursor-pointer"
                  >
                    {saveLastCollectedMutation.isPending ? 'Saving...' : 'Save'}
                  </button>
                </div>
                <p className="text-[11px] text-[#282521]/60">
                  Automatically updated when you clear, or enter any previous collected amount manually.
                </p>
              </form>
            </div>
          </div>

          <div className="bg-[#FFFFFF] border border-[#282521]/10 p-6">
            <h2 className="font-serif text-xl text-[#282521] mb-4">Recent Orders</h2>
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead>
                  <tr className="border-b border-[#282521]/10 text-[10px] uppercase tracking-[0.16em] text-[#282521]/60">
                    <th className="py-3 pr-4">Order #</th>
                    <th className="py-3 pr-4">Customer</th>
                    <th className="py-3 pr-4">Order Status</th>
                    <th className="py-3 pr-4">Payment</th>
                    <th className="py-3 text-right">Total</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#282521]/8">
                  {(data?.recentOrders || []).map((o) => (
                    <tr key={o._id}>
                      <td className="py-3 pr-4 font-medium">{o.orderNumber}</td>
                      <td className="py-3 pr-4">{o.customerName}</td>
                      <td className="py-3 pr-4 uppercase text-[10px] tracking-[0.12em]">
                        {o.orderStatus}
                      </td>
                      <td className="py-3 pr-4 uppercase text-[10px] tracking-[0.12em]">
                        {o.paymentStatus}
                      </td>
                      <td className="py-3 text-right font-medium">
                        ₹{o.total.toLocaleString('en-IN')}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </>
      )}
    </div>
  );
}
