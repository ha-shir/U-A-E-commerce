import { Link } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { Bell, ArrowRight } from 'lucide-react';
import {
  ResponsiveContainer,
  AreaChart,
  Area,
  XAxis,
  YAxis,
  Tooltip,
  CartesianGrid,
} from 'recharts';
import { api } from '../services/api';

export default function OverviewPage() {
  const { data, isLoading } = useQuery({
    queryKey: ['admin-analytics'],
    queryFn: async () => {
      const res = await api.get('/admin/analytics');
      return res.data.data;
    },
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

          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
            <div className="lg:col-span-8 bg-[#FFFFFF] border border-[#282521]/10 p-6">
              <h2 className="font-serif text-xl text-[#282521] mb-4">Daily Revenue Trend</h2>
              {data?.salesTrend?.length > 0 ? (
                <div className="h-64">
                  <ResponsiveContainer width="100%" height="100%">
                    <AreaChart data={data.salesTrend}>
                      <CartesianGrid strokeDasharray="3 3" stroke="#E4D7C5" />
                      <XAxis dataKey="date" tick={{ fontSize: 11 }} />
                      <YAxis tick={{ fontSize: 11 }} />
                      <Tooltip />
                      <Area
                        type="monotone"
                        dataKey="revenue"
                        stroke="#AD9065"
                        fill="#E4D7C5"
                        fillOpacity={0.5}
                      />
                    </AreaChart>
                  </ResponsiveContainer>
                </div>
              ) : (
                <p className="text-xs text-[#282521]/60 py-16 text-center">
                  No order trend data in selected range yet.
                </p>
              )}
            </div>

            <div className="lg:col-span-4 bg-[#FFFFFF] border border-[#282521]/10 p-6 space-y-4">
              <h2 className="font-serif text-xl text-[#282521]">Best-Selling Materials</h2>
              {data?.bestSellingProducts?.length > 0 ? (
                <div className="space-y-3">
                  {data.bestSellingProducts.map((p) => (
                    <div
                      key={p.id}
                      className="flex items-center justify-between border-b border-[#282521]/8 pb-2.5 text-xs"
                    >
                      <div>
                        <p className="font-medium text-[#282521]">{p.name}</p>
                        <p className="text-[#282521]/55">{p.quantitySold} units sold</p>
                      </div>
                      <span className="font-medium">₹{p.revenue.toLocaleString('en-IN')}</span>
                    </div>
                  ))}
                </div>
              ) : (
                <p className="text-xs text-[#282521]/60">No sales recorded yet.</p>
              )}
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
