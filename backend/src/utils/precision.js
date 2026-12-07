/**
 * Precision helpers for currency (integer paise/minor units) and
 * fixed-point fractional inventory quantities (scaled by 1000 -> 3 decimal places).
 * Avoids IEEE-754 floating-point drift on meter/gram calculations.
 */
export const QTY_SCALE = 1000;

export function toMinorUnits(rupees) {
  return Math.round(Number(rupees) * 100);
}

export function fromMinorUnits(paise) {
  return Number((Number(paise) / 100).toFixed(2));
}

export function toScaledQty(qty) {
  return Math.round(Number(qty) * QTY_SCALE);
}

export function fromScaledQty(scaled) {
  return Number((Number(scaled) / QTY_SCALE).toFixed(3));
}

export function isValidIncrement(qty, minQty, increment) {
  const qScaled = toScaledQty(qty);
  const minScaled = toScaledQty(minQty);
  const incScaled = toScaledQty(increment);

  if (qScaled < minScaled) return false;
  if (incScaled <= 0) return true;
  const diff = qScaled - minScaled;
  return diff % incScaled === 0;
}

export function calculateLineTotalMinor(unitPriceMinor, qty) {
  const qScaled = toScaledQty(qty);
  // unitPriceMinor * qScaled / QTY_SCALE rounded to nearest minor unit
  return Math.round((unitPriceMinor * qScaled) / QTY_SCALE);
}
