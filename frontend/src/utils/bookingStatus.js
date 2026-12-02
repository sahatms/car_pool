// Label & kelas status. Status booking dan status kendaraan dipisahkan.

// Label untuk pengguna (Riwayat Booking).
export const USER_BOOKING_STATUS_LABELS = {
  pending: "Menunggu Persetujuan",
  approved: "Sudah di Booking",
  cancelled: "Dibatalkan",
  completed: "Selesai",
};

// Label untuk menu admin.
export const ADMIN_BOOKING_STATUS_LABELS = {
  pending: "Pending",
  approved: "Approved",
  cancelled: "Dibatalkan",
  completed: "Selesai",
};

// Label kalender: approved TIDAK boleh bertuliskan "Disetujui".
export const CALENDAR_STATUS_LABELS = {
  pending: "Pending",
  approved: "Sudah di Booking",
  available: "Tersedia",
};

export const VEHICLE_STATUS_LABELS = {
  active: "Tersedia",
  inactive: "Tidak Tersedia",
};

export function getUserBookingStatusLabel(status) {
  return USER_BOOKING_STATUS_LABELS[status] || status || "-";
}

export function getAdminBookingStatusLabel(status) {
  return ADMIN_BOOKING_STATUS_LABELS[status] || status || "-";
}

export function getVehicleStatusLabel(status) {
  return VEHICLE_STATUS_LABELS[status] || status || "-";
}

export function formatDateTime(value) {
  if (!value) return "-";

  return parseDateTime(value).toLocaleString("id-ID", {
    day: "2-digit",
    month: "short",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });
}

// "2026-12-03 08:00:00" (waktu lokal dari API kalender/track) atau ISO.
export function parseDateTime(value) {
  if (value instanceof Date) return value;

  if (typeof value === "string" && /^\d{4}-\d{2}-\d{2}[ T]\d{2}:\d{2}/.test(value) && !/[zZ]|[+-]\d{2}:?\d{2}$/.test(value)) {
    const [datePart, timePart] = value.replace("T", " ").split(" ");
    const [y, m, d] = datePart.split("-").map(Number);
    const [hh, mm] = timePart.split(":").map(Number);
    return new Date(y, m - 1, d, hh, mm);
  }

  return new Date(value);
}
