import type { EmissionFactor } from "./emissionFactors";

const PERIOD_PATTERN = /^\d{4}-(0[1-9]|1[0-2])$/;
const MIN_PERIOD = "2000-01";
const MAX_QUANTITY = 1_000_000_000_000;

function normalizeUnit(unit: string): string {
  return unit.trim().toLowerCase().replace(/\s+/g, " ");
}

function getCurrentPeriodUtc(): string {
  const now = new Date();
  const month = String(now.getUTCMonth() + 1).padStart(2, "0");
  return `${now.getUTCFullYear()}-${month}`;
}

export function assertValidPeriod(period: string): string {
  const normalizedPeriod = period.trim();
  if (!PERIOD_PATTERN.test(normalizedPeriod)) {
    throw new Error("Invalid period format. Use YYYY-MM.");
  }
  if (normalizedPeriod < MIN_PERIOD) {
    throw new Error(`Period must be ${MIN_PERIOD} or later.`);
  }
  if (normalizedPeriod > getCurrentPeriodUtc()) {
    throw new Error("Period cannot be in the future.");
  }
  return normalizedPeriod;
}

export function assertCreateQuantity(quantity: number): number {
  if (!Number.isFinite(quantity) || quantity <= 0) {
    throw new Error("Quantity must be greater than 0.");
  }
  if (quantity > MAX_QUANTITY) {
    throw new Error(`Quantity exceeds maximum supported value (${MAX_QUANTITY}).`);
  }
  return quantity;
}

export function assertUpdateQuantity(quantity: number): number {
  if (!Number.isFinite(quantity) || quantity < 0) {
    throw new Error("Quantity must be a non-negative number.");
  }
  if (quantity > MAX_QUANTITY) {
    throw new Error(`Quantity exceeds maximum supported value (${MAX_QUANTITY}).`);
  }
  return quantity;
}

export function assertUnitMatchesFactor(unit: string, factor: EmissionFactor): string {
  const normalizedUnit = normalizeUnit(unit);
  const normalizedExpectedUnit = normalizeUnit(factor.unit);
  if (!normalizedUnit) {
    throw new Error(`Unit is required and must match the factor unit (${factor.unit}).`);
  }
  if (normalizedUnit !== normalizedExpectedUnit) {
    throw new Error(`Unit mismatch for selected factor. Expected "${factor.unit}".`);
  }
  return factor.unit;
}

export function sanitizeOptionalText(value: string | undefined, maxLength: number): string | undefined {
  if (value === undefined) return undefined;
  const trimmed = value.trim();
  if (!trimmed) return undefined;
  if (trimmed.length > maxLength) {
    throw new Error(`Text exceeds maximum length of ${maxLength} characters.`);
  }
  return trimmed;
}

export function sanitizeRequiredText(value: string, fieldName: string, maxLength: number): string {
  const trimmed = value.trim();
  if (!trimmed) {
    throw new Error(`${fieldName} is required.`);
  }
  if (trimmed.length > maxLength) {
    throw new Error(`${fieldName} exceeds maximum length of ${maxLength} characters.`);
  }
  return trimmed;
}
