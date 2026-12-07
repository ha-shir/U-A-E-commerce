import swaggerJsdoc from 'swagger-jsdoc';

const options = {
  definition: {
    openapi: '3.0.0',
    info: {
      title: 'MAISON ÉTOFFE — Luxury Textile E-commerce API',
      version: '1.0.0',
      description:
        'Versioned REST API for fabrics, laces, linings, and tailoring accessories with multi-unit decimal inventory, RBAC, Razorpay webhooks, and dynamic CMS.',
    },
    servers: [{ url: '/api/v1' }],
    components: {
      securitySchemes: {
        bearerAuth: {
          type: 'http',
          scheme: 'bearer',
          bearerFormat: 'JWT',
        },
      },
    },
    paths: {
      '/auth/register': { post: { tags: ['Auth'], summary: 'Register customer account' } },
      '/auth/login': { post: { tags: ['Auth'], summary: 'Customer login' } },
      '/auth/admin/login': { post: { tags: ['Auth'], summary: 'Admin & Staff login' } },
      '/categories': { get: { tags: ['Categories'], summary: 'List category hierarchy' } },
      '/products': { get: { tags: ['Products'], summary: 'Search & filter products' } },
      '/cart': { get: { tags: ['Cart'], summary: 'Get active cart with server totals' } },
      '/orders': { post: { tags: ['Orders'], summary: 'Create order & reserve stock' } },
      '/homepage': { get: { tags: ['CMS'], summary: 'Get dynamic homepage sections & banners' } },
      '/settings': { get: { tags: ['Settings'], summary: 'Get public storefront settings' } },
      '/admin/analytics': { get: { tags: ['Analytics'], summary: 'Real-time store KPIs & trends' } },
    },
  },
  apis: [],
};

export const swaggerSpec = swaggerJsdoc(options);
