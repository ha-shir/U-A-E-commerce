import { useState, useMemo } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { Check, MessageCircle, Pencil, Trash2, Plus, X } from 'lucide-react';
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

export default function OrdersPage() {
  const qc = useQueryClient();
  const { addToast } = useToast();
  const [statusFilter, setStatusFilter] = useState('');
  const [confirmClearAllOpen, setConfirmClearAllOpen] = useState(false);
  const [deletingOrder, setDeletingOrder] = useState(null);
  const [editingOrder, setEditingOrder] = useState(null);
  const [editItems, setEditItems] = useState([]);
  const [addProductSearch, setAddProductSearch] = useState('');
  const [selectedAddProductId, setSelectedAddProductId] = useState('');
  const [selectedAddColorName, setSelectedAddColorName] = useState('');
  const [addQty, setAddQty] = useState(1);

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

  const { data: catalogData } = useQuery({
    queryKey: ['admin-products-for-orders'],
    queryFn: async () => (await api.get('/products', { params: { limit: 100 } })).data.data,
    enabled: Boolean(editingOrder),
  });

  const catalogProducts = catalogData?.products || [];
  const catalogById = useMemo(
    () => new Map(catalogProducts.map((p) => [String(p._id || p.id), p])),
    [catalogProducts]
  );

  const filteredAddProducts = useMemo(() => {
    const q = addProductSearch.trim().toLowerCase();
    if (!q) return catalogProducts;
    return catalogProducts.filter(
      (p) =>
        (p.name || '').toLowerCase().includes(q) ||
        (p.sku || '').toLowerCase().includes(q)
    );
  }, [catalogProducts, addProductSearch]);

  const selectedAddProduct = useMemo(
    () => catalogProducts.find((p) => String(p._id || p.id) === selectedAddProductId) || null,
    [catalogProducts, selectedAddProductId]
  );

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

  const saveOrderItemsMutation = useMutation({
    mutationFn: ({ id, isWhatsapp, items }) =>
      isWhatsapp
        ? api.patch(`/admin/enquiries/${id}/items`, { items })
        : api.patch(`/admin/orders/${id}/items`, { items }),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['admin-orders'] });
      qc.invalidateQueries({ queryKey: ['admin-enquiries'] });
      qc.invalidateQueries({ queryKey: ['admin-analytics'] });
      setEditingOrder(null);
      setEditItems([]);
      addToast('Order products updated');
    },
    onError: (err) => {
      addToast(err?.response?.data?.error?.message || err?.response?.data?.message || 'Failed to update order items', 'error');
    },
  });

  const clearAllOrdersMutation = useMutation({
    mutationFn: () => api.delete('/admin/orders/clear-all'),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['admin-orders'] });
      qc.invalidateQueries({ queryKey: ['admin-enquiries'] });
      qc.invalidateQueries({ queryKey: ['admin-analytics'] });
      qc.invalidateQueries({ queryKey: ['admin-charity-stats'] });
      invalidateApiCache('/settings');
      setConfirmClearAllOpen(false);
      addToast('All orders cleared');
    },
    onError: (err) => {
      addToast(err?.response?.data?.error?.message || err?.response?.data?.message || 'Failed to clear orders', 'error');
    },
  });

  const deleteOrderMutation = useMutation({
    mutationFn: ({ id, isWhatsapp }) =>
      isWhatsapp
        ? api.delete(`/admin/enquiries/${id}`)
        : api.delete(`/admin/orders/${id}`),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['admin-orders'] });
      qc.invalidateQueries({ queryKey: ['admin-enquiries'] });
      qc.invalidateQueries({ queryKey: ['admin-analytics'] });
      qc.invalidateQueries({ queryKey: ['admin-charity-stats'] });
      invalidateApiCache('/settings');
      setDeletingOrder(null);
      addToast('Order deleted');
    },
    onError: (err) => {
      addToast(err?.response?.data?.error?.message || err?.response?.data?.message || 'Failed to delete order', 'error');
    },
  });

  const openEditModal = (row) => {
    setEditingOrder(row);
    setEditItems(
      (row.rawItems || []).map((it) => ({
        productId: it.productId || it.product || '',
        productSlug: it.productSlug || '',
        productName: it.productName || '',
        sku: it.sku || '',
        imageUrl: it.imageUrl || '',
        colorName: it.colorName || it.variantLabel || '',
        colorHex: it.colorHex || '',
        unit: it.unit || it.sellingUnit || 'meter',
        quantity: Number(it.quantity) || 1,
        unitPrice: Number(it.unitPrice) || 0,
      }))
    );
    setAddProductSearch('');
    setSelectedAddProductId('');
    setSelectedAddColorName('');
    setAddQty(1);
  };

  const handleAddProductToOrder = () => {
    if (!selectedAddProduct) return;
    const matchedColor = (selectedAddProduct.colorVariants || []).find(
      (cv) => cv.name === selectedAddColorName
    );
    const effectivePrice =
      matchedColor?.price !== null && matchedColor?.price !== undefined
        ? Number(matchedColor.price)
        : Number(selectedAddProduct.price || selectedAddProduct.regularPrice || 0);
    const effectiveSku = (matchedColor?.sku || '').trim() || selectedAddProduct.sku || '';
    const effectiveImage =
      matchedColor?.images?.[0]?.url ||
      selectedAddProduct.images?.[0]?.url ||
      (typeof selectedAddProduct.images?.[0] === 'string' ? selectedAddProduct.images[0] : '') ||
      '';
    const qty = Math.max(0.1, Number(addQty) || selectedAddProduct.minOrderQuantity || 1);

    setEditItems((prev) => [
      ...prev,
      {
        productId: selectedAddProduct._id || selectedAddProduct.id,
        productSlug: selectedAddProduct.slug || '',
        productName: selectedAddProduct.name,
        sku: effectiveSku,
        imageUrl: effectiveImage,
        colorName: matchedColor?.name || selectedAddProduct.color || '',
        colorHex: matchedColor?.hex || selectedAddProduct.colorHex || '',
        unit: selectedAddProduct.sellingUnit || 'meter',
        quantity: qty,
        unitPrice: effectivePrice,
      },
    ]);
    setSelectedAddProductId('');
    setSelectedAddColorName('');
    setAddQty(1);
  };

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
      rawItems: o.items || [],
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
        rawItems: enq.items || [],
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
        <div className="flex flex-wrap items-center gap-3">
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

          <button
            type="button"
            onClick={() => setConfirmClearAllOpen(true)}
            disabled={unifiedRows.length === 0 || clearAllOrdersMutation.isPending}
            className="inline-flex items-center gap-1.5 px-4 py-2 border border-red-700 text-red-700 bg-[#FFFFFF] text-xs uppercase tracking-[0.12em] font-medium hover:bg-red-700 hover:text-white disabled:opacity-40 transition-colors cursor-pointer"
          >
            <Trash2 className="w-3.5 h-3.5" />
            <span>Clear All Products</span>
          </button>
        </div>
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
                        {STATUS_OPTIONS.map((s) => (
                          <option key={s} value={s}>
                            {s}
                          </option>
                        ))}
                      </select>

                      <button
                        type="button"
                        onClick={() => openEditModal(row)}
                        title="Edit order products"
                        className="inline-flex items-center gap-1 px-2.5 py-1.5 border border-[#282521]/20 text-[11px] uppercase tracking-[0.08em] text-[#282521] hover:border-[#651728] hover:text-[#651728] transition-colors cursor-pointer"
                      >
                        <Pencil className="w-3 h-3" />
                        <span>Edit</span>
                      </button>

                      <button
                        type="button"
                        onClick={() => setDeletingOrder(row)}
                        title="Delete order"
                        className="inline-flex items-center gap-1 px-2.5 py-1.5 border border-red-300 text-[11px] uppercase tracking-[0.08em] text-red-700 hover:bg-red-700 hover:text-white transition-colors cursor-pointer"
                      >
                        <Trash2 className="w-3 h-3" />
                        <span>Delete</span>
                      </button>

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

      {/* Confirm Delete Single Order Modal */}
      {deletingOrder && (
        <div className="fixed inset-0 z-50 bg-[#282521]/50 backdrop-blur-[2px] flex items-center justify-center p-4">
          <div className="bg-[#FFFFFF] border border-[#282521]/15 w-full max-w-md p-6 space-y-5 shadow-2xl">
            <div className="space-y-2">
              <p className="text-[10px] uppercase tracking-[0.18em] text-[#651728] font-semibold">
                {deletingOrder.orderNumber} · {deletingOrder.customerName}
              </p>
              <h2 className="font-serif text-xl text-[#282521]">
                Are you sure you want to delete this order?
              </h2>
            </div>
            <div className="flex items-center justify-end gap-3 pt-2">
              <button
                type="button"
                onClick={() => setDeletingOrder(null)}
                disabled={deleteOrderMutation.isPending}
                className="px-4 py-2 border border-[#282521]/20 text-xs uppercase tracking-[0.14em] text-[#282521] hover:bg-[#F5EFE6] cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={() =>
                  deleteOrderMutation.mutate({
                    id: deletingOrder._id,
                    isWhatsapp: deletingOrder.isWhatsapp,
                  })
                }
                disabled={deleteOrderMutation.isPending}
                className="px-5 py-2 bg-red-700 text-[#FCFAF7] text-xs uppercase tracking-[0.14em] font-medium hover:bg-red-800 disabled:opacity-50 cursor-pointer"
              >
                {deleteOrderMutation.isPending ? 'Deleting...' : 'Delete Order'}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Confirm Clear All Products Modal */}
      {confirmClearAllOpen && (
        <div className="fixed inset-0 z-50 bg-[#282521]/50 backdrop-blur-[2px] flex items-center justify-center p-4">
          <div className="bg-[#FFFFFF] border border-[#282521]/15 w-full max-w-md p-6 space-y-5 shadow-2xl">
            <div className="space-y-2">
              <p className="text-[10px] uppercase tracking-[0.18em] text-[#651728] font-semibold">
                Clear All Products
              </p>
              <h2 className="font-serif text-xl text-[#282521]">
                Are you sure you want to confirm this action?
              </h2>
            </div>
            <div className="flex items-center justify-end gap-3 pt-2">
              <button
                type="button"
                onClick={() => setConfirmClearAllOpen(false)}
                disabled={clearAllOrdersMutation.isPending}
                className="px-4 py-2 border border-[#282521]/20 text-xs uppercase tracking-[0.14em] text-[#282521] hover:bg-[#F5EFE6] cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={() => clearAllOrdersMutation.mutate()}
                disabled={clearAllOrdersMutation.isPending}
                className="px-5 py-2 bg-[#651728] text-[#FCFAF7] text-xs uppercase tracking-[0.14em] font-medium hover:bg-[#48101D] disabled:opacity-50 cursor-pointer"
              >
                {clearAllOrdersMutation.isPending ? 'Clearing...' : 'Confirm'}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Edit Order Products Modal */}
      {editingOrder && (
        <div className="fixed inset-0 z-50 bg-[#282521]/50 backdrop-blur-[2px] flex items-center justify-center p-4">
          <div className="bg-[#FFFFFF] border border-[#282521]/15 w-full max-w-3xl max-h-[90vh] flex flex-col shadow-2xl">
            <div className="px-6 py-4 border-b border-[#282521]/10 flex items-center justify-between">
              <div>
                <p className="text-[10px] uppercase tracking-[0.18em] text-[#AD9065]">
                  {editingOrder.orderNumber} · {editingOrder.customerName}
                </p>
                <h2 className="font-serif text-2xl text-[#282521]">Edit Order Products</h2>
              </div>
              <button
                type="button"
                onClick={() => setEditingOrder(null)}
                className="p-1.5 text-[#282521]/60 hover:text-[#282521] cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="flex-1 overflow-y-auto p-6 space-y-6 text-xs">
              {/* Current Order Items */}
              <div className="space-y-3">
                <p className="text-[10px] uppercase tracking-[0.16em] text-[#282521]/65 font-semibold">
                  Order Items ({editItems.length})
                </p>
                {editItems.length === 0 ? (
                  <p className="p-4 border border-dashed border-[#651728]/35 bg-[#FDF9F4] text-[#651728]">
                    No items left in this order. Add a replacement product below or close and mark the order as Cancelled.
                  </p>
                ) : (
                  <div className="space-y-2.5">
                    {editItems.map((item, idx) => {
                      const catalogMatch = item.productId ? catalogById.get(String(item.productId)) : null;
                      const isSoldOut = catalogMatch && !catalogMatch.inStock;
                      return (
                        <div
                          key={`${item.productId || item.productName}-${idx}`}
                          className="border border-[#282521]/12 bg-[#FDFBF7] p-3.5 flex flex-col sm:flex-row sm:items-center gap-3"
                        >
                          {item.imageUrl && (
                            <img
                              src={item.imageUrl}
                              alt={item.productName}
                              className="w-12 h-14 object-cover bg-[#E4D7C5]/40 border border-[#282521]/10 shrink-0"
                            />
                          )}
                          <div className="flex-1 min-w-0 space-y-1">
                            <div className="flex flex-wrap items-center gap-2">
                              <p className="font-medium text-sm text-[#282521]">{item.productName}</p>
                              {isSoldOut && (
                                <span className="px-2 py-0.5 bg-[#651728] text-white text-[9px] uppercase tracking-[0.12em]">
                                  Out of Stock
                                </span>
                              )}
                            </div>
                            {item.sku && (
                              <p className="text-[10px] font-mono text-[#282521]/60">SKU: {item.sku}</p>
                            )}
                          </div>

                          <div className="flex flex-wrap items-center gap-2">
                            <input
                              type="text"
                              placeholder="Color / Variant"
                              value={item.colorName}
                              onChange={(e) => {
                                const val = e.target.value;
                                setEditItems((prev) =>
                                  prev.map((it, i) => (i === idx ? { ...it, colorName: val } : it))
                                );
                              }}
                              className="w-28 px-2.5 py-1.5 border border-[#282521]/20 bg-white text-[11px]"
                            />
                            <div className="flex items-center gap-1">
                              <input
                                type="number"
                                min="0.1"
                                step="0.1"
                                value={item.quantity}
                                onChange={(e) => {
                                  const val = e.target.value;
                                  setEditItems((prev) =>
                                    prev.map((it, i) => (i === idx ? { ...it, quantity: val } : it))
                                  );
                                }}
                                className="w-20 px-2 py-1.5 border border-[#282521]/20 bg-white text-[11px]"
                              />
                              <span className="text-[10px] text-[#282521]/60">{item.unit}</span>
                            </div>
                            <div className="flex items-center gap-1">
                              <span className="text-[11px] text-[#282521]/60">₹</span>
                              <input
                                type="number"
                                min="0"
                                step="0.01"
                                value={item.unitPrice}
                                onChange={(e) => {
                                  const val = e.target.value;
                                  setEditItems((prev) =>
                                    prev.map((it, i) => (i === idx ? { ...it, unitPrice: val } : it))
                                  );
                                }}
                                className="w-24 px-2 py-1.5 border border-[#282521]/20 bg-white text-[11px]"
                              />
                            </div>
                            <button
                              type="button"
                              onClick={() =>
                                setEditItems((prev) => prev.filter((_, i) => i !== idx))
                              }
                              title="Remove item"
                              className="p-1.5 border border-red-300 text-red-700 hover:bg-red-700 hover:text-white transition-colors cursor-pointer"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>

              {/* Add Replacement / New Product */}
              <div className="border-t border-[#282521]/10 pt-5 space-y-3">
                <p className="text-[10px] uppercase tracking-[0.16em] text-[#651728] font-semibold">
                  Add Product to Order
                </p>
                <div className="grid grid-cols-1 sm:grid-cols-12 gap-2.5 items-end">
                  <div className="sm:col-span-5 space-y-1">
                    <input
                      type="text"
                      placeholder="Search product by name or SKU..."
                      value={addProductSearch}
                      onChange={(e) => setAddProductSearch(e.target.value)}
                      className="w-full px-3 py-2 border border-[#282521]/20 bg-white text-xs"
                    />
                    <select
                      value={selectedAddProductId}
                      onChange={(e) => {
                        const pid = e.target.value;
                        setSelectedAddProductId(pid);
                        const prod = catalogProducts.find((p) => String(p._id || p.id) === pid);
                        setSelectedAddColorName(prod?.colorVariants?.[0]?.name || '');
                        setAddQty(prod?.minOrderQuantity || 1);
                      }}
                      className="w-full px-3 py-2 border border-[#282521]/20 bg-white text-xs"
                    >
                      <option value="">Select a product...</option>
                      {filteredAddProducts.map((p) => (
                        <option key={p._id || p.id} value={p._id || p.id}>
                          {p.name} — ₹{p.price}/{p.sellingUnit}
                          {!p.inStock ? ' (Out of Stock)' : ''}
                        </option>
                      ))}
                    </select>
                  </div>

                  <div className="sm:col-span-3">
                    <label className="block text-[10px] uppercase tracking-[0.12em] text-[#282521]/60 mb-1">
                      Color
                    </label>
                    <select
                      value={selectedAddColorName}
                      onChange={(e) => setSelectedAddColorName(e.target.value)}
                      disabled={!selectedAddProduct?.colorVariants?.length}
                      className="w-full px-2.5 py-2 border border-[#282521]/20 bg-white text-xs disabled:opacity-50"
                    >
                      {!selectedAddProduct?.colorVariants?.length ? (
                        <option value="">Default</option>
                      ) : (
                        selectedAddProduct.colorVariants.map((cv) => (
                          <option key={cv.name} value={cv.name}>
                            {cv.name}
                            {cv.price !== null && cv.price !== undefined ? ` (₹${cv.price})` : ''}
                          </option>
                        ))
                      )}
                    </select>
                  </div>

                  <div className="sm:col-span-2">
                    <label className="block text-[10px] uppercase tracking-[0.12em] text-[#282521]/60 mb-1">
                      Qty
                    </label>
                    <input
                      type="number"
                      min="0.1"
                      step="0.1"
                      value={addQty}
                      onChange={(e) => setAddQty(e.target.value)}
                      className="w-full px-2.5 py-2 border border-[#282521]/20 bg-white text-xs"
                    />
                  </div>

                  <div className="sm:col-span-2">
                    <button
                      type="button"
                      disabled={!selectedAddProduct}
                      onClick={handleAddProductToOrder}
                      className="w-full inline-flex items-center justify-center gap-1 px-3 py-2 bg-[#282521] text-[#FCFAF7] text-[11px] uppercase tracking-[0.12em] hover:bg-[#651728] disabled:opacity-40 cursor-pointer"
                    >
                      <Plus className="w-3.5 h-3.5" />
                      <span>Add</span>
                    </button>
                  </div>
                </div>
              </div>
            </div>

            <div className="px-6 py-4 border-t border-[#282521]/10 bg-[#FDF9F4] flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div className="text-xs">
                <span className="uppercase tracking-[0.14em] text-[#282521]/65">Items Subtotal: </span>
                <span className="font-serif text-xl text-[#651728]">
                  ₹
                  {editItems
                    .reduce(
                      (sum, it) => sum + (Number(it.quantity) || 0) * (Number(it.unitPrice) || 0),
                      0
                    )
                    .toLocaleString('en-IN')}
                </span>
              </div>
              <div className="flex items-center gap-2.5">
                <button
                  type="button"
                  onClick={() => setEditingOrder(null)}
                  className="px-4 py-2 border border-[#282521]/20 text-xs uppercase tracking-[0.14em] text-[#282521] hover:bg-white cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="button"
                  disabled={editItems.length === 0 || saveOrderItemsMutation.isPending}
                  onClick={() =>
                    saveOrderItemsMutation.mutate({
                      id: editingOrder._id,
                      isWhatsapp: editingOrder.isWhatsapp,
                      items: editItems,
                    })
                  }
                  className="px-5 py-2 bg-[#651728] text-[#FCFAF7] text-xs uppercase tracking-[0.16em] hover:bg-[#48101D] disabled:opacity-40 cursor-pointer"
                >
                  {saveOrderItemsMutation.isPending ? 'Saving...' : 'Save Order Changes'}
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
