const PERIOD_PATTERN = /^\d{4}-(0[1-9]|1[0-2])$/;
const MIN_PERIOD = "2000-01";
const MAX_QUANTITY = 1_000_000_000_000;

function normalizeUnit(unit) {
  return unit.trim().toLowerCase().replace(/\s+/g, " ");
}

export function getCurrentPeriodUtc(date = new Date()) {
  const month = String(date.getUTCMonth() + 1).padStart(2, "0");
  return `${date.getUTCFullYear()}-${month}`;
}

export function validatePeriod(period, now = new Date()) {
  const normalizedPeriod = period.trim();
  if (!PERIOD_PATTERN.test(normalizedPeriod)) {
    return { ok: false, reason: "format" };
  }
  if (normalizedPeriod < MIN_PERIOD) {
    return { ok: false, reason: "minimum" };
  }
  if (normalizedPeriod > getCurrentPeriodUtc(now)) {
    return { ok: false, reason: "future" };
  }
  return { ok: true, value: normalizedPeriod };
}

export function validateCreateQuantity(quantity) {
  if (!Number.isFinite(quantity) || quantity <= 0) {
    return { ok: false, reason: "non_positive" };
  }
  if (quantity > MAX_QUANTITY) {
    return { ok: false, reason: "too_large" };
  }
  return { ok: true, value: quantity };
}

export function validateUpdateQuantity(quantity) {
  if (!Number.isFinite(quantity) || quantity < 0) {
    return { ok: false, reason: "negative" };
  }
  if (quantity > MAX_QUANTITY) {
    return { ok: false, reason: "too_large" };
  }
  return { ok: true, value: quantity };
}

export function validateUnitMatchesFactor(unit, factorUnit) {
  const normalizedInputUnit = normalizeUnit(unit);
  const normalizedFactorUnit = normalizeUnit(factorUnit);
  if (!normalizedInputUnit) {
    return { ok: false, reason: "missing" };
  }
  if (normalizedInputUnit !== normalizedFactorUnit) {
    return { ok: false, reason: "mismatch" };
  }
  return { ok: true, value: factorUnit };
}
