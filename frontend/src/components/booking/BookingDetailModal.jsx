import { useState } from "react";
import { approveAdminBooking, cancelAdminBooking } from "../../services/api";
import {
  formatDateTime,
  getAdminBookingStatusLabel,
} from "../../utils/bookingStatus";

function Row({ label, children }) {
  return (
    <p>
      <strong>{label}:</strong> {children ?? "-"}
    </p>
  );
}

/**
 * Detail booking admin yang dipakai bersama oleh Dashboard dan
 * Manajemen Booking: Informasi Booking, Data Pemohon, Data Kendaraan,
 * Jadwal Peminjaman. Tombol Setujui/Batalkan tampil bila onUpdated diberikan.
 */
export default function BookingDetailModal({ booking, onClose, onUpdated }) {
  const [mode, setMode] = useState(null); // "approve" | "cancel" | null
  const [documentReceived, setDocumentReceived] = useState(false);
  const [reason, setReason] = useState("");
  const [processing, setProcessing] = useState(false);
  const [error, setError] = useState("");

  if (!booking) return null;

  const usage = booking.vehicle_usage || booking.vehicleUsage;
  const canAct = typeof onUpdated === "function";
  const canApprove = canAct && booking.status === "pending";
  const canCancel =
    canAct && ["pending", "approved"].includes(booking.status) && !usage;

  async function submit() {
    try {
      setProcessing(true);
      setError("");

      const result =
        mode === "approve"
          ? await approveAdminBooking(booking.id, { document_received: documentReceived })
          : await cancelAdminBooking(booking.id, { cancellation_reason: reason || null });

      setMode(null);
      onUpdated(result.data, result.message);
    } catch (err) {
      setError(err.message);
    } finally {
      setProcessing(false);
    }
  }

  return (
    <div className="modal-overlay" onClick={onClose}>
      <div className="modal-content" onClick={(e) => e.stopPropagation()}>
        <div className="modal-header">
          <div>
            <h2>Detail Booking</h2>
            <p>Informasi lengkap pengajuan peminjaman kendaraan.</p>
          </div>
          <button type="button" className="btn-close" onClick={onClose} aria-label="Tutup">
            ×
          </button>
        </div>

        <div className="detail-booking-content">
          <h3>Informasi Booking</h3>
          <Row label="Kode Booking">{booking.booking_code}</Row>
          <p>
            <strong>Status:</strong>{" "}
            <span className={`booking-status status-${booking.status}`}>
              {getAdminBookingStatusLabel(booking.status)}
            </span>
          </p>
          <Row label="Tujuan">{booking.destination}</Row>
          <Row label="Keperluan">{booking.purpose}</Row>
          <Row label="Diajukan">{formatDateTime(booking.created_at)}</Row>
          {booking.approved_at && (
            <Row label="Disetujui">
              {formatDateTime(booking.approved_at)}
              {booking.approved_by?.name ? ` oleh ${booking.approved_by.name}` : ""}
            </Row>
          )}
          {booking.cancelled_at && (
            <>
              <Row label="Dibatalkan">
                {formatDateTime(booking.cancelled_at)}
                {booking.cancelled_by?.name ? ` oleh ${booking.cancelled_by.name}` : ""}
              </Row>
              <Row label="Alasan Pembatalan">{booking.cancellation_reason || "-"}</Row>
            </>
          )}

          <h3>Data Pemohon</h3>
          <Row label="Nama">{booking.borrower?.full_name || "-"}</Row>
          <Row label="NIP">{booking.borrower?.employee_number || "-"}</Row>
          <Row label="Bagian">{booking.borrower?.department || "-"}</Row>
          <Row label="No. Telepon">{booking.borrower?.phone_number || "-"}</Row>

          <h3>Data Kendaraan</h3>
          <Row label="Merek">{booking.vehicle?.brand || "-"}</Row>
          <Row label="Nomor Polisi">{booking.vehicle?.license_plate || "-"}</Row>

          <h3>Jadwal Peminjaman</h3>
          <Row label="Jumlah Penumpang">{booking.passenger_count ?? "-"}</Row>
          <Row label="Nama Pengemudi">{booking.driver_name || "-"}</Row>
          <Row label="Mulai">{formatDateTime(booking.start_datetime)}</Row>
          <Row label="Selesai">{formatDateTime(booking.end_datetime)}</Row>
        </div>

        {mode === "approve" && (
          <div className="booking-action-panel">
            <label className="checkbox-row">
              <input
                type="checkbox"
                checked={documentReceived}
                onChange={(e) => setDocumentReceived(e.target.checked)}
              />
              Dokumen Model C yang sudah ditandatangani telah diterima.
            </label>
          </div>
        )}

        {mode === "cancel" && (
          <div className="booking-action-panel">
            <label>
              Alasan pembatalan (opsional)
              <textarea
                value={reason}
                onChange={(e) => setReason(e.target.value)}
                placeholder="Contoh: data pemohon salah, kegiatan dibatalkan"
              />
            </label>
          </div>
        )}

        {error && <div className="usage-error-message">{error}</div>}

        <div className="modal-footer">
          {mode === null && canApprove && (
            <button type="button" className="btn-approve" onClick={() => setMode("approve")}>
              Setujui
            </button>
          )}

          {mode === null && canCancel && (
            <button type="button" className="btn-delete" onClick={() => setMode("cancel")}>
              Batalkan
            </button>
          )}

          {mode === "approve" && (
            <button
              type="button"
              className="btn-approve"
              onClick={submit}
              disabled={processing || !documentReceived}
            >
              {processing ? "Memproses..." : "Konfirmasi Setujui"}
            </button>
          )}

          {mode === "cancel" && (
            <button type="button" className="btn-delete" onClick={submit} disabled={processing}>
              {processing ? "Memproses..." : "Konfirmasi Batalkan"}
            </button>
          )}

          <button
            type="button"
            className="btn-cancel"
            onClick={() => {
              if (mode) {
                setMode(null);
                setError("");
              } else {
                onClose();
              }
            }}
          >
            {mode ? "Kembali" : "Tutup"}
          </button>
        </div>
      </div>
    </div>
  );
}
