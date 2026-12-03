// Format tanggal, uang, dan label untuk tampilan admin.
import { parseDateTime } from "./bookingStatus";

// "2026-12-17T16:00:00.000000Z" (tanggal Laravel dalam UTC) atau "2026-12-18"
// -> Date lokal. Kolom date Laravel diserialisasi sebagai tengah malam WITA dalam UTC.
function toLocalDate(value) {
    if (!value) return null;

    if (/^\d{4}-\d{2}-\d{2}$/.test(value)) {
        const [y, m, d] = value.split("-").map(Number);
        return new Date(y, m - 1, d);
    }

    const date = parseDateTime(value);
    return Number.isNaN(date.getTime()) ? null : date;
}

export function formatDate(value) {
    const date = toLocalDate(value);
    if (!date) return "-";

    return date.toLocaleDateString("id-ID", {
        day: "2-digit",
        month: "short",
        year: "numeric",
    });
}

// Nilai untuk <input type="date">: "YYYY-MM-DD" (waktu lokal).
export function toDateInput(value) {
    const date = toLocalDate(value);
    if (!date) return "";

    const pad = (n) => String(n).padStart(2, "0");
    return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`;
}

export function formatCurrency(value) {
    if (value === null || value === undefined || value === "") return "-";

    return `Rp ${Number(value).toLocaleString("id-ID")}`;
}

export function formatNumber(value, suffix = "") {
    if (value === null || value === undefined || value === "") return "-";

    return `${Number(value).toLocaleString("id-ID")}${suffix}`;
}

/* ---------- Label & warna status ---------- */

export const VEHICLE_TYPE_LABELS = {
    "2_wheels": "2 Roda",
    "4_wheels": "4 Roda",
    "6_wheels": "6 Roda",
};

export const OWNERSHIP_LABELS = {
    company_owned: "Milik Perusahaan",
    rented: "Sewa",
    borrowed: "Pinjam",
};

export const VEHICLE_STATUS = {
    active: { label: "Tersedia", tone: "success" },
    inactive: { label: "Tidak Tersedia", tone: "danger" },
};

export const BOOKING_STATUS_TONES = {
    pending: "warning",
    approved: "info",
    cancelled: "neutral",
    completed: "success",
};

export const MAINTENANCE_TYPE_LABELS = {
    routine_service: "Servis Rutin",
    repair: "Perbaikan",
    spare_part_replacement: "Penggantian Suku Cadang",
    other: "Lainnya",
};

export const MAINTENANCE_STATUS = {
    scheduled: { label: "Dijadwalkan", tone: "info" },
    in_progress: { label: "Sedang Berlangsung", tone: "warning" },
    completed: { label: "Selesai", tone: "success" },
    cancelled: { label: "Dibatalkan", tone: "neutral" },
};

export const TAX_TYPE_LABELS = {
    pajak_kendaraan: "Pajak Kendaraan",
    KIR: "KIR",
};

// Warna pengingat pajak berdasarkan teks dari backend.
export function getTaxReminderTone(record) {
    if (record.payment_status === "Lunas") return "success";

    const reminder = record.reminder_status || "";

    if (reminder.startsWith("Terlambat")) return "danger";
    if (reminder === "Hari ini") return "danger";

    const days = parseInt(reminder, 10);
    if (!Number.isNaN(days) && days <= 30) return "warning";

    return "info";
}

export function vehicleName(vehicle) {
    if (!vehicle) return "-";
    return `${vehicle.brand || "-"}${vehicle.license_plate ? ` · ${vehicle.license_plate}` : ""}`;
}
