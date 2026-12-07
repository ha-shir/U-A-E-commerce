export function getWhatsAppNumber(liveSettings, fallbackNumber = '') {
  const raw = liveSettings?.whatsappNumber || fallbackNumber || '';
  return String(raw).replace(/[^0-9]/g, '');
}

export function resolvePublicUrl(url) {
  const trimmed = String(url || '').trim();
  if (!trimmed) return '';
  if (trimmed.startsWith('/') && typeof window !== 'undefined') {
    return `${window.location.origin}${trimmed}`;
  }
  return trimmed;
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
