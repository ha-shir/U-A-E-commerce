import { useState, useMemo } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { Check, MessageCircle } from 'lucide-react';
import { api } from '../services/api';
import { invalidateApiCache } from '../../services/api';
import { useToast } from '../context/ToastContext';

const STATUS_OPTIONS = [
  'pending',
  'confirmed',
  'processing',
  'packed',
  'shipped',
  'delivered',
  'cancelled',
  'return_requested',
  'returned',
];

const WHATSAPP_STATUS_OPTIONS = ['pending', 'confirmed', 'shipped', 'delivered', 'cancelled'];

export default function OrdersPage() {
  const qc = useQueryClient();
  const { addToast } = useToast();
  const [statusFilter, setStatusFilter] = useState('');

  const { data, isLoading } = useQuery({
    queryKey: ['admin-orders', statusFilter],
    queryFn: async () =>
      (await api.get('/admin/orders', { params: { status: statusFilter || undefined } })).data.data,
  });

  const { data: enquiryData, isLoading: enquiriesLoading } = useQuery({
    queryKey: ['admin-enquiries'],
    queryFn: async () => (await api.get('/admin/enquiries')).data.data,
    refetchInterval: 15000,
  });

  const statusMutation = useMutation({
    mutationFn: ({ id, status }) => api.patch(`/admin/orders/${id}/status`, { status }),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['admin-orders'] });
      qc.invalidateQueries({ queryKey: ['admin-analytics'] });
      invalidateApiCache('/settings');
      addToast('Order status updated');
    },
    onError: (err) => addToast(err.response?.data?.message || 'Invalid transition', 'error'),
  });

  const markReadMutation = useMutation({
    mutationFn: (id) => api.patch(`/admin/enquiries/${id}/read`),
    onSuccess: () => qc.invalidateQueries({ queryKey: ['admin-enquiries'] }),
  });

  const enquiryStatusMutation = useMutation({
    mutationFn: ({ id, status }) => api.patch(`/admin/enquiries/${id}/status`, { status }),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['admin-enquiries'] });
      qc.invalidateQueries({ queryKey: ['admin-analytics'] });
      invalidateApiCache('/settings');
      addToast('Order status updated');
    },
  });

  const unreadEnquiries = enquiryData?.unreadCount || 0;

  const unifiedRows = useMemo(() => {
    const regularOrders = (data?.orders || []).map((o) => ({
      _id: o._id,
      isWhatsapp: false,
      isRead: true,
      orderNumber: o.orderNumber,
      createdAt: o.createdAt,
      customerName: o.customerName,
      customerSub: o.customerEmail || o.customerPhone || '',
      itemsSummary:
        (o.items || []).map((it) => `${it.productName} (${it.quantity} ${it.unit || 'pc'})`).join(', ') ||
        `${o.items?.length || 0} items`,
      paymentLabel: `${o.paymentMethod || 'cod'} · ${o.paymentStatus || 'pending'}`,
      total: o.total || 0,
      status: o.orderStatus || 'pending',
    }));

    const whatsappOrders = (enquiryData?.enquiries || [])
      .filter((enq) => !statusFilter || (enq.status || 'pending') === statusFilter)
      .map((enq) => ({
        _id: enq._id,
        isWhatsapp: true,
        isRead: Boolean(enq.isRead),
        orderNumber: `WA-${String(enq._id).slice(-6).toUpperCase()}`,
        createdAt: enq.createdAt,
        customerName: enq.customerName,
        customerSub: [enq.customerPhone, enq.location].filter(Boolean).join(' · '),
        itemsSummary:
          (enq.items || []).map((it) => `${it.productName} (${it.quantity} ${it.unit})`).join(', ') ||
          'Product enquiry',
        paymentLabel: 'WHATSAPP · UPI / DIRECT',
        total: enq.totalAmount || 0,
        status: enq.status || 'pending',
      }));

    return [...regularOrders, ...whatsappOrders].sort(
      (a, b) => new Date(b.createdAt) - new Date(a.createdAt)
    );
  }, [data?.orders, enquiryData?.enquiries, statusFilter]);

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          <div>
            <p className="text-[11px] uppercase tracking-[0.2em] text-[#AD9065]">Fulfillment</p>
            <h1 className="font-serif text-3xl text-[#282521]">Orders</h1>
          </div>
          {unreadEnquiries > 0 && (
            <span className="px-2.5 py-1 rounded-full bg-[#651728] text-[#FCFAF7] text-[10px] uppercase tracking-[0.14em] font-semibold">
              {unreadEnquiries} New Message{unreadEnquiries > 1 ? 's' : ''}
            </span>
          )}
        </div>
        <select
          value={statusFilter}
          onChange={(e) => setStatusFilter(e.target.value)}
          className="px-4 py-2 bg-[#FFFFFF] border border-[#282521]/15 text-xs uppercase tracking-[0.12em]"
        >
          <option value="">All Statuses</option>
          {STATUS_OPTIONS.map((s) => (
            <option key={s} value={s}>
              {s}
            </option>
          ))}
        </select>
      </div>

      <div className="bg-[#FFFFFF] border border-[#282521]/10 overflow-x-auto">
        <table className="w-full text-left text-xs">
          <thead>
            <tr className="border-b border-[#282521]/10 text-[10px] uppercase tracking-[0.16em] text-[#282521]/60">
              <th className="py-3.5 px-4">Order #</th>
              <th className="py-3.5 px-4">Customer</th>
              <th className="py-3.5 px-4">Items</th>
              <th className="py-3.5 px-4">Payment</th>
              <th className="py-3.5 px-4">Total</th>
              <th className="py-3.5 px-4">Status</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-[#282521]/8">
            {isLoading && enquiriesLoading ? (
              <tr>
                <td colSpan={6} className="py-10 text-center text-[#282521]/50">
                  Loading orders...
                </td>
              </tr>
            ) : unifiedRows.length === 0 ? (
              <tr>
                <td colSpan={6} className="py-10 text-center text-[#282521]/50">
                  No orders found.
                </td>
              </tr>
            ) : (
              unifiedRows.map((row) => (
                <tr
                  key={`${row.isWhatsapp ? 'wa' : 'ord'}-${row._id}`}
                  className={!row.isRead ? 'bg-[#FDF9F4]' : undefined}
                >
                  <td className="py-3.5 px-4 align-top">
                    <div className="flex items-center gap-1.5 font-medium">
                      {row.isWhatsapp && (
                        <MessageCircle className="w-3.5 h-3.5 text-[#651728] shrink-0" />
                      )}
                      <span>{row.orderNumber}</span>
                      {!row.isRead && (
                        <span className="px-1.5 py-0.5 rounded bg-[#651728] text-white text-[9px] uppercase tracking-[0.1em]">
                          New
                        </span>
                      )}
                    </div>
                    <p className="text-[10px] text-[#282521]/50 mt-0.5">
                      {new Date(row.createdAt).toLocaleString()}
                    </p>
                  </td>
                  <td className="py-3.5 px-4 align-top">
                    <p className="font-medium text-[#282521]">{row.customerName}</p>
                    {row.customerSub && (
                      <p className="text-[#282521]/60 mt-0.5">{row.customerSub}</p>
                    )}
                  </td>
                  <td className="py-3.5 px-4 align-top max-w-xs">
                    <p className="text-[#282521]/85 leading-relaxed">{row.itemsSummary}</p>
                  </td>
                  <td className="py-3.5 px-4 align-top uppercase text-[10px] text-[#282521]/75 whitespace-nowrap">
                    {row.paymentLabel}
                  </td>
                  <td className="py-3.5 px-4 align-top font-medium whitespace-nowrap">
                    ₹{row.total.toLocaleString('en-IN')}
                  </td>
                  <td className="py-3.5 px-4 align-top">
                    <div className="flex items-center gap-2">
                      <select
                        value={row.status}
                        onChange={(e) => {
                          const nextStatus = e.target.value;
                          if (row.isWhatsapp) {
                            enquiryStatusMutation.mutate({ id: row._id, status: nextStatus });
                          } else {
                            statusMutation.mutate({ id: row._id, status: nextStatus });
                          }
                        }}
                        className="px-2.5 py-1.5 border border-[#282521]/20 bg-white text-[11px] uppercase"
                      >
                        {(row.isWhatsapp ? WHATSAPP_STATUS_OPTIONS : STATUS_OPTIONS).map((s) => (
                          <option key={s} value={s}>
                            {s}
                          </option>
                        ))}
                      </select>

                      {row.isWhatsapp && !row.isRead && (
                        <button
                          type="button"
                          onClick={() => markReadMutation.mutate(row._id)}
                          title="Mark Read"
                          className="p-1.5 border border-[#282521]/20 text-[#282521] hover:bg-[#282521] hover:text-white transition-colors"
                        >
                          <Check className="w-3.5 h-3.5" />
                        </button>
                      )}
                    </div>
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}
