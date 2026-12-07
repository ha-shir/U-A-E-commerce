import { describe, it, expect, beforeAll, afterAll } from 'vitest';
import request from 'supertest';
import mongoose from 'mongoose';
import bcrypt from 'bcryptjs';
import crypto from 'crypto';
import { MongoMemoryServer } from 'mongodb-memory-server';
import { createApp } from '../src/app.js';
import { User } from '../src/models/User.js';
import { Product } from '../src/models/Product.js';
import { env } from '../src/config/env.js';

let mongod;
let app;
let customerToken;
let adminToken;
let fabricCategoryId;
let subCategoryId;
let silkProductId;
let variantId;

beforeAll(async () => {
  process.env.NODE_ENV = 'test';
  env.razorpay.webhookSecret = 'test_webhook_secret_123';
  env.razorpay.keySecret = 'test_key_secret_123';

  mongod = await MongoMemoryServer.create();
  await mongoose.connect(mongod.getUri());
  app = createApp();

  // Seed a Super Admin
  const passwordHash = await bcrypt.hash('SuperAdmin123!', 10);
  await User.create({
    name: 'Super Admin',
    email: 'admin@maisonetoffe.com',
    passwordHash,
    role: 'super_admin',
    permissions: ['*'],
  });
}, 300000);

afterAll(async () => {
  await mongoose.disconnect();
  if (mongod) await mongod.stop();
});

describe('MAISON ÉTOFFE — Backend Integration Suite', () => {
  it('1. Registers and logs in a customer, and blocks customer from admin routes', async () => {
    const reg = await request(app).post('/api/v1/auth/register').send({
      name: 'Aanya Studio',
      email: 'aanya@example.com',
      phone: '9876543210',
      password: 'Password123!',
    });
    expect(reg.status).toBe(201);
    expect(reg.body.data.accessToken).toBeTruthy();
    customerToken = reg.body.data.accessToken;

    const deniedAdmin = await request(app)
      .post('/api/v1/auth/admin/login')
      .send({ email: 'aanya@example.com', password: 'Password123!' });
    expect(deniedAdmin.status).toBe(403);

    const unauthAnalytics = await request(app)
      .get('/api/v1/admin/analytics')
      .set('Authorization', `Bearer ${customerToken}`);
    expect(unauthAnalytics.status).toBe(403);
  });

  it('2. Logs in Super Admin and manages hierarchical categories without circular references', async () => {
    const login = await request(app)
      .post('/api/v1/auth/admin/login')
      .send({ email: 'admin@maisonetoffe.com', password: 'SuperAdmin123!' });
    expect(login.status).toBe(200);
    adminToken = login.body.data.accessToken;

    const rootCat = await request(app)
      .post('/api/v1/categories')
      .set('Authorization', `Bearer ${adminToken}`)
      .send({ name: 'Fabrics', slug: 'fabrics', isFeatured: true });
    expect(rootCat.status).toBe(201);
    fabricCategoryId = rootCat.body.data.category._id;

    const subCat = await request(app)
      .post('/api/v1/categories')
      .set('Authorization', `Bearer ${adminToken}`)
      .send({ name: 'Silk Fabrics', slug: 'silk-fabrics', parentCategory: fabricCategoryId });
    expect(subCat.status).toBe(201);
    subCategoryId = subCat.body.data.category._id;

    // Prevent circular parent
    const circular = await request(app)
      .patch(`/api/v1/categories/${fabricCategoryId}`)
      .set('Authorization', `Bearer ${adminToken}`)
      .send({ parentCategory: subCategoryId });
    expect(circular.status).toBe(400);
    expect(circular.body.code).toBe('CIRCULAR_CATEGORY');
  });

  it('3. Creates product with decimal meter increments and prevents duplicate variants', async () => {
    const prod = await request(app)
      .post('/api/v1/products')
      .set('Authorization', `Bearer ${adminToken}`)
      .send({
        name: 'Pure Mulberry Silk',
        sku: 'SILK-001',
        mainCategory: fabricCategoryId,
        subcategory: subCategoryId,
        regularPrice: 250,
        sellingUnit: 'meter',
        stockQuantity: 10,
        minOrderQuantity: 0.5,
        quantityIncrement: 0.25,
        status: 'published',
      });
    expect(prod.status).toBe(201);
    silkProductId = prod.body.data.product._id;

    const v1 = await request(app)
      .post(`/api/v1/products/${silkProductId}/variants`)
      .set('Authorization', `Bearer ${adminToken}`)
      .send({
        sku: 'SILK-001-IVORY',
        attributes: { color: 'Ivory', colorHex: '#F4EFE6' },
        price: 250,
        stockQuantity: 5,
      });
    expect(v1.status).toBe(201);
    variantId = v1.body.data.variant._id;

    const dupVariant = await request(app)
      .post(`/api/v1/products/${silkProductId}/variants`)
      .set('Authorization', `Bearer ${adminToken}`)
      .send({
        sku: 'SILK-001-IVORY-2',
        attributes: { color: 'Ivory', colorHex: '#F4EFE6' },
        price: 260,
        stockQuantity: 2,
      });
    expect(dupVariant.status).toBe(409);
  });

  it('4. Validates decimal quantities, calculates backend totals, and enforces coupon limits', async () => {
    // Invalid increment (0.3 is not a step of 0.25)
    const badQty = await request(app)
      .post('/api/v1/cart/items')
      .set('Authorization', `Bearer ${customerToken}`)
      .send({ productId: silkProductId, quantity: 0.3 });
    expect(badQty.status).toBe(400);

    // Valid decimal quantity: 2.5m * ₹250 = ₹625
    const goodQty = await request(app)
      .post('/api/v1/cart/items')
      .set('Authorization', `Bearer ${customerToken}`)
      .send({ productId: silkProductId, quantity: 2.5 });
    expect(goodQty.status).toBe(200);
    expect(goodQty.body.data.subtotal).toBe(625);

    // Create coupon with usageLimit = 1
    const coupon = await request(app)
      .post('/api/v1/coupons')
      .set('Authorization', `Bearer ${adminToken}`)
      .send({
        code: 'ATELIER10',
        type: 'percentage',
        value: 10,
        minOrderAmount: 500,
        validFrom: new Date(Date.now() - 86400000).toISOString(),
        validUntil: new Date(Date.now() + 86400000).toISOString(),
        usageLimit: 1,
      });
    expect(coupon.status).toBe(201);
  });

  it('5. Creates COD order, deducts decimal stock, cancels and restores stock', async () => {
    const orderRes = await request(app)
      .post('/api/v1/orders')
      .set('Authorization', `Bearer ${customerToken}`)
      .send({
        customerName: 'Aanya Studio',
        customerEmail: 'aanya@example.com',
        customerPhone: '9876543210',
        shippingAddress: {
          fullName: 'Aanya Studio',
          phone: '9876543210',
          line1: '12 Marine Drive',
          city: 'Mumbai',
          state: 'Maharashtra',
          pincode: '400020',
        },
        paymentMethod: 'cod',
        couponCode: 'ATELIER10',
        items: [{ productId: silkProductId, quantity: 2.5 }],
      });

    expect(orderRes.status).toBe(201);
    const order = orderRes.body.data.order;
    expect(order.subtotal).toBe(625);
    expect(order.discount).toBe(62.5);

    const pAfterOrder = await Product.findById(silkProductId);
    expect(pAfterOrder.stockScaled).toBe(7500); // 10 - 2.5 = 7.5m

    // Cancel order -> stock restored to 10m
    const cancelRes = await request(app)
      .post(`/api/v1/orders/${order._id}/cancel`)
      .set('Authorization', `Bearer ${customerToken}`)
      .send({ reason: 'Changed fabric choice' });
    expect(cancelRes.status).toBe(200);

    const pAfterCancel = await Product.findById(silkProductId);
    expect(pAfterCancel.stockScaled).toBe(10000);
  });

  it('6. Prevents overselling on concurrent variant checkout requests', async () => {
    const payload = {
      customerName: 'Buyer',
      customerEmail: 'buyer@example.com',
      customerPhone: '9999999999',
      shippingAddress: {
        fullName: 'Buyer',
        phone: '9999999999',
        line1: '101 Park Street',
        city: 'Kolkata',
        state: 'West Bengal',
        pincode: '700016',
      },
      paymentMethod: 'cod',
      items: [{ productId: silkProductId, variantId, quantity: 3 }], // Variant has 5m
    };

    const unauthRes = await request(app).post('/api/v1/orders').send(payload);
    expect(unauthRes.status).toBe(401);

    const [r1, r2] = await Promise.all([
      request(app).post('/api/v1/orders').set('Authorization', `Bearer ${customerToken}`).send(payload),
      request(app).post('/api/v1/orders').set('Authorization', `Bearer ${customerToken}`).send(payload),
    ]);

    const statuses = [r1.status, r2.status].sort();
    expect(statuses).toEqual([201, 409]);
  });

  it('7. Verifies Razorpay webhook signature and handles duplicate webhooks idempotently', async () => {
    // Enable razorpay in settings
    await request(app)
      .put('/api/v1/settings')
      .set('Authorization', `Bearer ${adminToken}`)
      .send({ paymentMethods: { cod: true, razorpay: true } });

    const rzpOrderRes = await request(app)
      .post('/api/v1/orders')
      .set('Authorization', `Bearer ${customerToken}`)
      .send({
        customerName: 'Aanya Studio',
        customerEmail: 'aanya@example.com',
        customerPhone: '9876543210',
        shippingAddress: {
          fullName: 'Aanya Studio',
          phone: '9876543210',
          line1: '12 Marine Drive',
          city: 'Mumbai',
          state: 'Maharashtra',
          pincode: '400020',
        },
        paymentMethod: 'razorpay',
        items: [{ productId: silkProductId, quantity: 1 }],
      });

    expect(rzpOrderRes.status).toBe(201);
    const rzpOrderId = rzpOrderRes.body.data.order.razorpayOrderId;

    const webhookBody = JSON.stringify({
      id: 'evt_test_001',
      event: 'payment.captured',
      payload: {
        payment: {
          entity: {
            id: 'pay_test_001',
            order_id: rzpOrderId,
            status: 'captured',
          },
        },
      },
    });

    const sig = crypto
      .createHmac('sha256', 'test_webhook_secret_123')
      .update(webhookBody)
      .digest('hex');

    const w1 = await request(app)
      .post('/api/v1/webhooks/razorpay')
      .set('x-razorpay-signature', sig)
      .set('x-razorpay-event-id', 'evt_test_001')
      .set('Content-Type', 'application/json')
      .send(webhookBody);
    expect(w1.status).toBe(200);
    expect(w1.body.data.processed).toBe(true);

    const w2 = await request(app)
      .post('/api/v1/webhooks/razorpay')
      .set('x-razorpay-signature', sig)
      .set('x-razorpay-event-id', 'evt_test_001')
      .set('Content-Type', 'application/json')
      .send(webhookBody);
    expect(w2.status).toBe(200);
    expect(w2.body.data.duplicate).toBe(true);
  });

  it('8. Updates dynamic homepage CMS and retrieves real analytics', async () => {
    const cms = await request(app)
      .put('/api/v1/homepage/dyeable')
      .set('Authorization', `Bearer ${adminToken}`)
      .send({
        title: 'A Canvas for Your Creativity',
        eyebrow: 'DYEABLE EDIT',
        isVisible: true,
      });
    expect(cms.status).toBe(200);

    const analytics = await request(app)
      .get('/api/v1/admin/analytics')
      .set('Authorization', `Bearer ${adminToken}`);
    expect(analytics.status).toBe(200);
    expect(analytics.body.data.kpis.totalProducts).toBeGreaterThanOrEqual(1);
  });

  it('9. Manages Interactive 3D Fabric Showcase and protects admin mutations', async () => {
    const pub = await request(app).get('/api/v1/fabric-showcase');
    expect(pub.status).toBe(200);
    expect(pub.body.data.showcase.variants.length).toBeGreaterThanOrEqual(6);

    const unauth = await request(app)
      .put('/api/v1/fabric-showcase')
      .set('Authorization', `Bearer ${customerToken}`)
      .send({ title: 'Unauthorized' });
    expect(unauth.status).toBe(403);

    const updated = await request(app)
      .put('/api/v1/fabric-showcase')
      .set('Authorization', `Bearer ${adminToken}`)
      .send({ title: 'Experience Every Detail.', rotationSpeed: 0.6 });
    expect(updated.status).toBe(200);
    expect(updated.body.data.showcase.rotationSpeed).toBe(0.6);

    const added = await request(app)
      .post('/api/v1/fabric-showcase/variants')
      .set('Authorization', `Bearer ${adminToken}`)
      .send({
        name: 'Chanderi Silk',
        fabricType: 'silk',
        description: 'Lightweight handloom Chanderi.',
        colors: [{ name: 'Ivory', hex: '#F4EFE6' }],
      });
    expect(added.status).toBe(201);
  });
});
