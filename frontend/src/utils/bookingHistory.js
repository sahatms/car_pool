// Riwayat booking user disimpan di browser (user tidak login).
// Hanya id & token yang disimpan; data terbaru selalu diambil dari backend.

const STORAGE_KEY = "car_pool_booking_history";

export function getSavedBookings() {
  try {
    const items = JSON.parse(localStorage.getItem(STORAGE_KEY) || "[]");
    return Array.isArray(items) ? items : [];
  } catch {
    return [];
  }
}

export function saveBookingReference(id, token) {
  if (!id || !token) return;

  const items = getSavedBookings().filter((item) => item.id !== id);
  items.unshift({ id, token, savedAt: new Date().toISOString() });

  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(items.slice(0, 50)));
  } catch {
    // Penyimpanan browser tidak tersedia: riwayat hanya bertahan di sesi ini.
  }
}

export function removeBookingReference(id) {
  try {
    localStorage.setItem(
      STORAGE_KEY,
      JSON.stringify(getSavedBookings().filter((item) => item.id !== id))
    );
  } catch {
    // abaikan
  }
}
