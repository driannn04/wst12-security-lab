/**
 * Validasi input produk. Mengembalikan nilai yang sudah dinormalisasi,
 * atau null bila input tidak memenuhi aturan.
 */
const MAX_NAME_LENGTH = 60;
const MAX_PRICE = 1_000_000_000;

export function validateProductName(value: unknown): string | null {
  if (typeof value !== "string") return null;
  const name = value.trim();
  if (name.length === 0 || name.length > MAX_NAME_LENGTH) return null;
  return name;
}

export function validatePrice(value: unknown): number | null {
  if (typeof value !== "number") return null;
  // Number.isInteger menolak NaN, Infinity, dan pecahan.
  if (!Number.isInteger(value)) return null;
  if (value < 1 || value > MAX_PRICE) return null;
  return value;
}
