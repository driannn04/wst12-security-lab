/**
 * LATIHAN: Perbaiki validasi input berdasarkan pengujian di tests/.
 * JANGAN mengubah file tes. Kesalahan di sini sengaja disiapkan.
 */
export function validateProductName(value: unknown): string | null {
  if (typeof value !== "string") return null;
  return value; // TODO: cek nilai kosong, spasi, dan panjang maksimal 60 karakter
}

export function validatePrice(value: unknown): number | null {
  if (typeof value !== "number") return null;
  return value; // TODO: hanya bilangan bulat positif dengan batas wajar
}
