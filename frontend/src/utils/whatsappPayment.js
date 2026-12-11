export function getWhatsAppNumber(liveSettings, fallbackNumber = '') {
  const raw = liveSettings?.whatsappNumber || fallbackNumber || '';
  let digits = String(raw).replace(/[^0-9]/g, '');
  if (digits.length === 10) {
    digits = `91${digits}`;
  }
  return digits;
}

const DEFAULT_PUBLIC_ORIGIN = 'https://u-a-e-commerce.vercel.app';

export function getPublicSiteOrigin() {
  const envOrigin = String(import.meta.env.VITE_PUBLIC_SITE_URL || '')
    .trim()
    .replace(/\/+$/, '');
  if (envOrigin && !/localhost|127\.0\.0\.1/i.test(envOrigin)) {
    return envOrigin;
  }
  if (typeof window !== 'undefined') {
    const origin = window.location.origin;
    if (origin && !/localhost|127\.0\.0\.1/i.test(origin)) {
      return origin;
    }
  }
  return DEFAULT_PUBLIC_ORIGIN;
}

export function resolvePublicUrl(url) {
  const trimmed = String(url || '').trim();
  if (!trimmed) return '';
  if (trimmed.startsWith('/')) {
    return `${getPublicSiteOrigin()}${trimmed}`;
  }
  return trimmed;
}

export function getProductImageUrl(product, color = null, activeIdx = 0) {
  const colorImg = color?.images?.[activeIdx] || color?.images?.[0];
  const prodImg = product?.images?.[activeIdx] || product?.images?.[0] || product?.image;
  const raw =
    (typeof colorImg === 'string' ? colorImg : colorImg?.url) ||
    (typeof prodImg === 'string' ? prodImg : prodImg?.url) ||
    '';
  return resolvePublicUrl(raw);
}

export function getProductPageUrl(product) {
  const slugOrId = product?.slug || product?._id || product?.id || '';
  if (!slugOrId) return '';
  return `${getPublicSiteOrigin()}/product/${encodeURIComponent(slugOrId)}`;
}

export function getProductShareUrl(product, colorName = '') {
  const slugOrId = product?.slug || product?._id || product?.id || '';
  if (!slugOrId) return '';
  const query =
    colorName && colorName !== 'Standard' ? `?color=${encodeURIComponent(colorName)}` : '';
  return `${getPublicSiteOrigin()}/product/${encodeURIComponent(slugOrId)}${query}`;
}

export function buildProductPreviewWhatsAppMessage({
  product,
  quantity,
  unitLabel,
  unitPriceFormatted,
  lineTotalFormatted,
  colorName = 'Standard',
  colorHex = '',
  extraLines = [],
  footerLines = [],
}) {
  const shareUrl = getProductShareUrl(product, colorName);
  const colorDisplay = colorHex
    ? `${colorName || 'Standard'} (${colorHex})`
    : colorName || 'Standard';

  return [
    "Hi U & A Creations, I'm interested in this product:",
    '',
    `• Product: ${product?.name || 'Product'}`,
    ...(product?.sku ? [`• Product Code (SKU): ${product.sku}`] : []),
    `• Color: ${colorDisplay}`,
    ...(product?.material ? [`• Material: ${product.material}`] : []),
    `• Quantity: ${quantity} ${unitLabel}`,
    `• Price: ${unitPriceFormatted} / ${product?.sellingUnit || 'meter'}`,
    `• Total: ${lineTotalFormatted}`,
    ...extraLines,
    ...(shareUrl ? ['', '• Product Link:', shareUrl] : []),
    ...footerLines,
    '',
    'Please share more details.',
  ].join('\n');
}

export function buildPaymentWhatsAppLines(liveSettings, amount, brandName = 'U & A Creations') {
  const upiId = String(liveSettings?.upiId || '').trim();
  const qrUrl = resolvePublicUrl(liveSettings?.upiQrImage?.url);
  const numericAmount = Number(amount);
  const amountQuery =
    Number.isFinite(numericAmount) && numericAmount > 0
      ? `&am=${numericAmount.toFixed(2)}`
      : '';
  const upiPayLink = upiId
    ? `upi://pay?pa=${encodeURIComponent(upiId)}&pn=${encodeURIComponent(
        brandName
      )}${amountQuery}&cu=INR`
    : '';

  const charityLines = [
    '',
    'CHARITY CONTRIBUTION',
    '₹10 from this total order amount goes toward Charity (included within the total — no extra payment).',
  ];

  if (!upiId && !qrUrl) return charityLines;

  return [
    ...charityLines,
    '',
    'PAYMENT SCANNER / UPI DETAILS',
    ...(upiId ? [`UPI ID: ${upiId}`] : []),
    ...(qrUrl ? [`Payment QR Scanner: ${qrUrl}`] : []),
    ...(upiPayLink ? [`Direct UPI Pay Link: ${upiPayLink}`] : []),
  ];
}
