import fs from 'fs';
import path from 'path';
import mongoose from 'mongoose';
import { fileURLToPath } from 'url';
import { Product } from '../models/Product.js';
import { ProductVariant } from '../models/ProductVariant.js';
import { fromMinorUnits } from '../utils/precision.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const DEFAULT_PUBLIC_ORIGIN = 'https://u-a-e-commerce.vercel.app';
const TEMPLATE_CACHE_TTL_MS = 5 * 60 * 1000;

let cachedTemplateHtml = '';
let cachedTemplateOrigin = '';
let cachedTemplateFetchedAt = 0;

function escapeHtml(str = '') {
  return String(str)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

export function resolvePublicOrigin(req) {
  const forwardedHost = String(req.headers['x-forwarded-host'] || '').split(',')[0].trim();
  const rawHost = forwardedHost || String(req.get('host') || '').trim();

  if (!rawHost || /localhost|127\.0\.0\.1/i.test(rawHost)) {
    const envOrigin = String(process.env.FRONTEND_URL || process.env.CLIENT_URL || '').trim().replace(/\/+$/, '');
    if (envOrigin && !/localhost|127\.0\.0\.1/i.test(envOrigin)) {
      return envOrigin.replace(/^http:\/\//i, 'https://');
    }
    return DEFAULT_PUBLIC_ORIGIN;
  }

  return `https://${rawHost}`;
}

/**
 * Ensures WhatsApp-compatible absolute HTTPS JPEG URL under 300KB.
 */
export function buildWhatsAppImageUrl(rawUrl, publicOrigin) {
  const trimmed = String(rawUrl || '').trim();
  if (!trimmed || /^data:/i.test(trimmed)) {
    return `${publicOrigin}/images/og-default.jpg`;
  }

  let absoluteUrl = trimmed;
  if (absoluteUrl.startsWith('/')) {
    if (absoluteUrl === '/images/logo.png') {
      return `${publicOrigin}/images/og-default.jpg`;
    }
    const localJpgMatch = absoluteUrl.match(/^\/images\/([^/]+)\.jpg$/i);
    if (localJpgMatch && !absoluteUrl.startsWith('/images/og/')) {
      return `${publicOrigin}/images/og/${localJpgMatch[1]}.jpg`;
    }
    absoluteUrl = `${publicOrigin}${absoluteUrl}`;
  } else if (/^https?:\/\/(localhost|127\.0\.0\.1)(:\d+)?/i.test(absoluteUrl)) {
    absoluteUrl = absoluteUrl.replace(/^https?:\/\/(localhost|127\.0\.0\.1)(:\d+)?/i, publicOrigin);
  } else if (absoluteUrl.startsWith('http://')) {
    absoluteUrl = absoluteUrl.replace(/^http:\/\//i, 'https://');
  }

  if (absoluteUrl.includes('res.cloudinary.com') && absoluteUrl.includes('/upload/')) {
    if (!absoluteUrl.includes('/upload/c_pad,b_white,w_1200,h_630,f_jpg')) {
      absoluteUrl = absoluteUrl.replace(
        '/upload/',
        '/upload/c_pad,b_white,w_1200,h_630,f_jpg,q_auto:good/'
      );
    }
    absoluteUrl = absoluteUrl.replace(/\.webp(\?.*)?$/i, '.jpg$1');
    absoluteUrl = absoluteUrl.replace(/\.avif(\?.*)?$/i, '.jpg$1');
  } else if (/\.webp(\?.*)?$/i.test(absoluteUrl)) {
    return `${publicOrigin}/images/og-default.jpg`;
  }

  return absoluteUrl;
}

async function fetchProductBySlugOrId(slugOrId, publicOrigin) {
  const key = String(slugOrId || '').trim();
  if (!key) return null;

  try {
    const query = mongoose.Types.ObjectId.isValid(key)
      ? { $or: [{ slug: key.toLowerCase() }, { _id: key }] }
      : { slug: key.toLowerCase() };

    const doc = await Product.findOne(query)
      .populate('mainCategory', 'name slug')
      .populate('subcategory', 'name slug')
      .lean();

    if (doc) {
      const variants = await ProductVariant.find({ product: doc._id, isActive: true }).lean();
      return { ...doc, variants };
    }
  } catch {
    // Fall through to HTTP API lookup if DB connection isn't ready
  }

  try {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 2500);
    const res = await fetch(`${publicOrigin}/api/v1/products/${encodeURIComponent(key)}`, {
      signal: controller.signal,
    });
    clearTimeout(timer);
    if (res.ok) {
      const data = await res.json();
      if (data?.product) return data.product;
    }
  } catch {
    // Fallback to null -> default store OG
  }

  return null;
}

async function loadIndexHtmlTemplate(publicOrigin) {
  const localCandidates = [
    path.resolve(__dirname, '../../../frontend/dist/index.html'),
    path.resolve(process.cwd(), 'frontend/dist/index.html'),
    path.resolve(process.cwd(), '../frontend/dist/index.html'),
    path.resolve(process.cwd(), 'dist/index.html'),
  ];

  for (const candidate of localCandidates) {
    try {
      if (fs.existsSync(candidate)) {
        const content = fs.readFileSync(candidate, 'utf8');
        if (content.includes('</head>')) return content;
      }
    } catch {
      // try next candidate
    }
  }

  const now = Date.now();
  if (
    cachedTemplateHtml &&
    cachedTemplateOrigin === publicOrigin &&
    now - cachedTemplateFetchedAt < TEMPLATE_CACHE_TTL_MS
  ) {
    return cachedTemplateHtml;
  }

  try {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 2500);
    const res = await fetch(`${publicOrigin}/index.html`, {
      signal: controller.signal,
      headers: { Accept: 'text/html' },
    });
    clearTimeout(timer);
    if (res.ok) {
      const html = await res.text();
      if (html.includes('</head>') && (html.includes('id="root"') || html.includes('/assets/'))) {
        cachedTemplateHtml = html;
        cachedTemplateOrigin = publicOrigin;
        cachedTemplateFetchedAt = now;
        return html;
      }
    }
  } catch {
    // Fallback to clean HTML below
  }

  return null;
}

function stripDefaultHeadTags(html) {
  return html
    .replace(/<title>[\s\S]*?<\/title>/gi, '')
    .replace(/<meta[^>]+name=["']description["'][^>]*\/?>/gi, '')
    .replace(/<meta[^>]+property=["']og:[^"']+["'][^>]*\/?>/gi, '')
    .replace(/<meta[^>]+(?:name|property)=["']twitter:[^"']+["'][^>]*\/?>/gi, '')
    .replace(/<link[^>]+rel=["']canonical["'][^>]*\/?>/gi, '');
}

function injectMetaTags(templateHtml, meta) {
  const ogTags = [
    `<title>${escapeHtml(meta.pageTitle)}</title>`,
    `<meta name="description" content="${escapeHtml(meta.description)}" />`,
    `<link rel="canonical" href="${escapeHtml(meta.url)}" />`,
    `<meta property="og:type" content="${escapeHtml(meta.type)}" />`,
    `<meta property="og:site_name" content="U &amp; A Creations By Angel Rose" />`,
    `<meta property="og:title" content="${escapeHtml(meta.ogTitle)}" />`,
    `<meta property="og:description" content="${escapeHtml(meta.description)}" />`,
    `<meta property="og:url" content="${escapeHtml(meta.url)}" />`,
    `<meta property="og:image" content="${escapeHtml(meta.image)}" />`,
    `<meta property="og:image:secure_url" content="${escapeHtml(meta.image)}" />`,
    `<meta property="og:image:type" content="image/jpeg" />`,
    `<meta property="og:image:width" content="1200" />`,
    `<meta property="og:image:height" content="630" />`,
    `<meta name="twitter:card" content="summary_large_image" />`,
    `<meta name="twitter:title" content="${escapeHtml(meta.ogTitle)}" />`,
    `<meta name="twitter:description" content="${escapeHtml(meta.description)}" />`,
    `<meta name="twitter:image" content="${escapeHtml(meta.image)}" />`,
  ].join('\n  ');

  if (templateHtml) {
    const cleaned = stripDefaultHeadTags(templateHtml);
    return cleaned.replace(/<\/head>/i, `  ${ogTags}\n</head>`);
  }

  return `<!doctype html>
<html lang="en">
<head>
  <meta charset="utf-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  ${ogTags}
</head>
<body>
  <p><a href="${escapeHtml(meta.url)}">${escapeHtml(meta.ogTitle)}</a></p>
</body>
</html>`;
}

export async function productOgHandler(req, res) {
  const publicOrigin = resolvePublicOrigin(req);
  const rawSlug =
    req.query?.slug ||
    req.params?.slug ||
    String(req.path || '')
      .replace(/^\/(products?|api\/v1\/share\/product)\//i, '')
      .split('/')[0];

  const slugOrId = String(rawSlug || '').trim().split('/')[0];
  const colorQuery = String(req.query?.color || '').trim().toLowerCase();

  const [product, templateHtml] = await Promise.all([
    fetchProductBySlugOrId(slugOrId, publicOrigin),
    loadIndexHtmlTemplate(publicOrigin),
  ]);

  let meta;
  if (product) {
    const matchedVariant = colorQuery
      ? (product.colorVariants || []).find(
          (cv) => (cv.name || '').trim().toLowerCase() === colorQuery
        ) ||
        (product.variants || []).find(
          (v) => (v.colorName || '').trim().toLowerCase() === colorQuery
        )
      : null;

    const candidateImages = [
      ...(matchedVariant?.images || []),
      ...(product.images || []),
    ]
      .map((im) => (typeof im === 'string' ? im : im?.url || ''))
      .filter((u) => u && !/^data:/i.test(u.trim()));

    const rawImage = candidateImages[0] || '';

    const price =
      product.price !== undefined
        ? Number(product.price)
        : fromMinorUnits(
            product.salePriceMinor !== null && product.salePriceMinor !== undefined
              ? product.salePriceMinor
              : product.regularPriceMinor
          );

    const variantLabel =
      matchedVariant?.name || matchedVariant?.colorName || product.color || 'Standard';
    const specsParts = [
      `₹${price.toLocaleString('en-IN')} / ${product.sellingUnit || 'meter'}`,
      variantLabel,
      product.material || product.mainCategory?.name || '',
    ].filter(Boolean);

    const canonicalSlug = product.slug || slugOrId;
    const canonicalPath = `/product/${encodeURIComponent(canonicalSlug)}${
      colorQuery && matchedVariant ? `?color=${encodeURIComponent(variantLabel)}` : ''
    }`;

    meta = {
      type: 'product',
      pageTitle: `${product.name} — U & A Creations By Angel Rose`,
      ogTitle: `${product.name} | U & A CREATIONS`,
      description: `${specsParts.join(' · ')} — Available at U & A Creations`,
      url: `${publicOrigin}${canonicalPath}`,
      image: buildWhatsAppImageUrl(rawImage, publicOrigin),
    };
  } else {
    meta = {
      type: 'website',
      pageTitle: 'U & A CREATIONS by Angel Rose — Bespoke Fabrics, Laces & Accessories',
      ogTitle: 'U & A CREATIONS by Angel Rose',
      description:
        'Discover premium fabrics, intricate laces, essential linings, and curated tailoring accessories.',
      url: `${publicOrigin}${req.originalUrl && req.originalUrl !== '/api/product-og' ? req.originalUrl : ''}`,
      image: `${publicOrigin}/images/og-default.jpg`,
    };
  }

  const finalHtml = injectMetaTags(templateHtml, meta);

  res.removeHeader('Content-Security-Policy');
  res.removeHeader('Cross-Origin-Embedder-Policy');
  res.setHeader('Content-Type', 'text/html; charset=utf-8');
  res.setHeader('Cache-Control', 'public, s-maxage=60, stale-while-revalidate=300');
  return res.status(200).send(finalHtml);
}
