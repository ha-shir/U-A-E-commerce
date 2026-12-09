import { Product } from '../models/Product.js';
import { User } from '../models/User.js';
import { Order } from '../models/Order.js';
import { Refund } from '../models/Refund.js';
import { WhatsappEnquiry } from '../models/WhatsappEnquiry.js';
import { asyncHandler, sendSuccess } from '../utils/apiResponse.js';
import { fromMinorUnits, fromScaledQty } from '../utils/precision.js';

export const getDashboardAnalytics = asyncHandler(async (req, res) => {
  const { startDate, endDate } = req.query;
  const dateFilter = {};
  if (startDate || endDate) {
    dateFilter.createdAt = {};
    if (startDate) dateFilter.createdAt.$gte = new Date(startDate);
    if (endDate) dateFilter.createdAt.$lte = new Date(endDate);
  }

  const [
    totalProducts,
    activeProducts,
    totalCustomers,
    orderCounts,
    revenueAgg,
    refundAgg,
    lowStockDocs,
    outOfStockDocs,
    bestSellingAgg,
    dailyTrendAgg,
    recentOrders,
    waCounts,
    waRevenueAgg,
    waDailyTrendAgg,
    recentWaEnquiries,
  ] = await Promise.all([
    Product.countDocuments({ status: { $ne: 'archived' } }),
    Product.countDocuments({ status: 'published', isVisible: true }),
    User.countDocuments({ role: 'customer' }),
    Order.aggregate([
      { $match: dateFilter },
      { $group: { _id: '$orderStatus', count: { $sum: 1 } } },
    ]),
    Order.aggregate([
      { $match: { ...dateFilter, orderStatus: { $ne: 'cancelled' } } },
      {
        $group: {
          _id: '$paymentStatus',
          totalMinor: { $sum: '$totalMinor' },
          count: { $sum: 1 },
        },
      },
    ]),
    Refund.aggregate([
      { $match: { ...dateFilter, status: 'processed' } },
      { $group: { _id: null, totalMinor: { $sum: '$amountMinor' } } },
    ]),
    Product.find({
      status: 'published',
      $expr: {
        $and: [
          { $gt: [{ $subtract: ['$stockScaled', '$reservedScaled'] }, 0] },
          { $lte: [{ $subtract: ['$stockScaled', '$reservedScaled'] }, '$lowStockThresholdScaled'] },
        ],
      },
    }).select('name sku stockScaled reservedScaled sellingUnit'),
    Product.find({
      status: 'published',
      $expr: { $lte: [{ $subtract: ['$stockScaled', '$reservedScaled'] }, 0] },
    }).select('name sku stockScaled reservedScaled sellingUnit'),
    Order.aggregate([
      { $match: { ...dateFilter, orderStatus: { $ne: 'cancelled' } } },
      { $unwind: '$items' },
      {
        $group: {
          _id: '$items.product',
          productName: { $first: '$items.productName' },
          sku: { $first: '$items.sku' },
          unitsSoldScaled: { $sum: '$items.quantityScaled' },
          revenueMinor: { $sum: '$items.lineTotalMinor' },
        },
      },
      { $sort: { revenueMinor: -1 } },
      { $limit: 6 },
    ]),
    Order.aggregate([
      { $match: { ...dateFilter, orderStatus: { $ne: 'cancelled' } } },
      {
        $group: {
          _id: { $dateToString: { format: '%Y-%m-%d', date: '$createdAt' } },
          orders: { $sum: 1 },
          revenueMinor: { $sum: '$totalMinor' },
        },
      },
      { $sort: { _id: 1 } },
      { $limit: 30 },
    ]),
    Order.find(dateFilter)
      .sort({ createdAt: -1 })
      .limit(8)
      .select('orderNumber customerName totalMinor orderStatus paymentStatus createdAt'),
    WhatsappEnquiry.aggregate([
      { $match: dateFilter },
      { $group: { _id: '$status', count: { $sum: 1 } } },
    ]),
    WhatsappEnquiry.aggregate([
      { $match: { ...dateFilter, status: { $ne: 'cancelled' } } },
      {
        $group: {
          _id: '$status',
          totalAmount: { $sum: '$totalAmount' },
          count: { $sum: 1 },
        },
      },
    ]),
    WhatsappEnquiry.aggregate([
      { $match: { ...dateFilter, status: { $ne: 'cancelled' } } },
      {
        $group: {
          _id: { $dateToString: { format: '%Y-%m-%d', date: '$createdAt' } },
          orders: { $sum: 1 },
          revenue: { $sum: '$totalAmount' },
        },
      },
      { $sort: { _id: 1 } },
      { $limit: 30 },
    ]),
    WhatsappEnquiry.find(dateFilter)
      .sort({ createdAt: -1 })
      .limit(8)
      .select('customerName totalAmount status createdAt'),
  ]);

  const statusMap = new Map(orderCounts.map((o) => [o._id, o.count]));
  const waStatusMap = new Map(waCounts.map((o) => [o._id, o.count]));

  const regularTotalOrders = orderCounts.reduce((acc, o) => acc + o.count, 0);
  const waTotalOrders = waCounts.reduce((acc, o) => acc + o.count, 0);
  const totalOrders = regularTotalOrders + waTotalOrders;

  const completedOrders =
    (statusMap.get('delivered') || 0) + (waStatusMap.get('delivered') || 0);
  const pendingOrders =
    (statusMap.get('pending') || 0) +
    (statusMap.get('confirmed') || 0) +
    (waStatusMap.get('pending') || 0) +
    (waStatusMap.get('confirmed') || 0);
  const cancelledOrders =
    (statusMap.get('cancelled') || 0) + (waStatusMap.get('cancelled') || 0);

  const collectedMinor = revenueAgg.find((r) => r._id === 'paid')?.totalMinor || 0;
  const unpaidMinor = revenueAgg.find((r) => r._id === 'pending')?.totalMinor || 0;
  const refundedMinor = refundAgg[0]?.totalMinor || 0;

  let waCollectedRupees = 0;
  let waPendingRupees = 0;
  waRevenueAgg.forEach((r) => {
    if (['confirmed', 'shipped', 'delivered'].includes(r._id)) {
      waCollectedRupees += Number(r.totalAmount) || 0;
    } else if (r._id === 'pending') {
      waPendingRupees += Number(r.totalAmount) || 0;
    }
  });

  // Merge daily trend across regular orders & WhatsApp orders
  const trendMap = new Map();
  dailyTrendAgg.forEach((d) => {
    trendMap.set(d._id, {
      date: d._id,
      orders: d.orders,
      revenue: fromMinorUnits(d.revenueMinor),
    });
  });
  waDailyTrendAgg.forEach((d) => {
    const existing = trendMap.get(d._id) || { date: d._id, orders: 0, revenue: 0 };
    existing.orders += d.orders;
    existing.revenue += Number(d.revenue) || 0;
    trendMap.set(d._id, existing);
  });
  const mergedTrend = Array.from(trendMap.values()).sort((a, b) =>
    a.date.localeCompare(b.date)
  );

  // Merge recent orders & recent WhatsApp orders
  const mergedRecentOrders = [
    ...recentOrders.map((o) => ({
      ...o.toObject(),
      total: fromMinorUnits(o.totalMinor),
    })),
    ...recentWaEnquiries.map((e) => ({
      _id: e._id,
      orderNumber: `WA-${String(e._id).slice(-6).toUpperCase()}`,
      customerName: e.customerName,
      orderStatus: e.status || 'pending',
      paymentStatus: e.status === 'pending' ? 'pending' : 'paid',
      createdAt: e.createdAt,
      total: Number(e.totalAmount) || 0,
    })),
  ]
    .sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt))
    .slice(0, 8);

  return sendSuccess(res, {
    kpis: {
      totalProducts,
      activeProducts,
      totalCustomers,
      totalOrders,
      completedOrders,
      pendingOrders,
      cancelledOrders,
      collectedRevenue: fromMinorUnits(collectedMinor) + waCollectedRupees,
      unpaidOrdersAmount: fromMinorUnits(unpaidMinor) + waPendingRupees,
      refundedAmount: fromMinorUnits(refundedMinor),
      lowStockCount: lowStockDocs.length,
      outOfStockCount: outOfStockDocs.length,
    },
    lowStockProducts: lowStockDocs.map((p) => ({
      id: p._id,
      name: p.name,
      sku: p.sku,
      available: fromScaledQty(p.stockScaled - p.reservedScaled),
      sellingUnit: p.sellingUnit,
    })),
    outOfStockProducts: outOfStockDocs.map((p) => ({
      id: p._id,
      name: p.name,
      sku: p.sku,
      sellingUnit: p.sellingUnit,
    })),
    bestSellingProducts: bestSellingAgg.map((b) => ({
      id: b._id,
      name: b.productName,
      sku: b.sku,
      quantitySold: fromScaledQty(b.unitsSoldScaled),
      revenue: fromMinorUnits(b.revenueMinor),
    })),
    salesTrend: mergedTrend,
    recentOrders: mergedRecentOrders,
  });
});

export const exportOrdersCsv = asyncHandler(async (_req, res) => {
  const orders = await Order.find().sort({ createdAt: -1 }).limit(1000);
  const header = 'OrderNumber,Date,CustomerName,Email,Status,PaymentMethod,PaymentStatus,TotalINR\n';
  const rows = orders
    .map((o) =>
      [
        o.orderNumber,
        o.createdAt.toISOString(),
        `"${o.customerName.replace(/"/g, '""')}"`,
        o.customerEmail,
        o.orderStatus,
        o.paymentMethod,
        o.paymentStatus,
        fromMinorUnits(o.totalMinor),
      ].join(',')
    )
    .join('\n');

  res.setHeader('Content-Type', 'text/csv');
  res.setHeader('Content-Disposition', 'attachment; filename="maison-etoffe-orders.csv"');
  return res.status(200).send(header + rows);
});
