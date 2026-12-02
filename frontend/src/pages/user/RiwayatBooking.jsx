import { useCallback, useEffect, useState } from "react";
import { trackBooking } from "../../services/api";
import {
  getSavedBookings,
  removeBookingReference,
} from "../../utils/bookingHistory";
import {
  formatDateTime,
  getUserBookingStatusLabel,
} from "../../utils/bookingStatus";

export default function RiwayatBooking({ notice, onDismissNotice }) {
  const [items, setItems] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const loadHistory = useCallback(async () => {
    const saved = getSavedBookings();

    setLoading(true);
    setError("");

    const results = await Promise.allSettled(
      saved.map((ref) => trackBooking(ref.id, ref.token))
    );

    const loaded = [];
    let failed = 0;

    results.forEach((result, index) => {
      if (result.status === "fulfilled") {
        loaded.push(result.value);
      } else if (result.reason?.status === 404) {
        // Booking sudah tidak ditemukan: hapus dari riwayat browser.
        removeBookingReference(saved[index].id);
      } else {
        failed += 1;
      }
    });

    setItems(loaded);

    if (failed > 0) {
      setError(
        `${failed} riwayat tidak dapat dimuat. Pastikan server berjalan, lalu muat ulang.`
      );
    }

    setLoading(false);
  }, []);

  useEffect(() => {
    loadHistory();
  }, [loadHistory]);

  return (
    <section className="page-content">
      <span className="eyebrow">ARSIP PENGAJUAN</span>
      <h1 className="page-title">Riwayat Booking</h1>
      <p className="page-description">
        Daftar pengajuan peminjaman yang dibuat dari perangkat ini.
      </p>

      {notice && (
        <div className="history-notice">
          <span>✓ {notice}</span>
          <button type="button" onClick={onDismissNotice} aria-label="Tutup">×</button>
        </div>
      )}

      <div className="history-toolbar">
        <button
          type="button"
          className="outline-button"
          onClick={loadHistory}
          disabled={loading}
        >
          {loading ? "Memuat..." : "↻ Perbarui status"}
        </button>
      </div>

      {error && <div className="form-error">{error}</div>}

      {loading && items.length === 0 ? (
        <div className="empty-panel">
          <p>Memuat riwayat booking...</p>
        </div>
      ) : items.length === 0 ? (
        <div className="empty-panel">
          <div className="empty-icon">▤</div>
          <h3>Belum ada riwayat booking</h3>
          <p>Pengajuan yang kamu buat akan muncul di halaman ini.</p>
        </div>
      ) : (
        <div className="history-list">
          {items.map((item) => (
            <article className="history-card" key={item.id}>
              <div className="history-car">🚙</div>

              <div className="history-detail">
                <span className="history-code">{item.booking_code}</span>
                <strong>
                  {item.vehicle?.brand || "-"}
                  <span className="history-plate"> · {item.vehicle?.license_plate || "-"}</span>
                </strong>
                <small>
                  {formatDateTime(item.start_datetime)} – {formatDateTime(item.end_datetime)}
                </small>
                <small>Tujuan: {item.destination}</small>
                {item.status === "cancelled" && item.cancellation_reason && (
                  <small className="history-reason">
                    Alasan pembatalan: {item.cancellation_reason}
                  </small>
                )}
              </div>

              <div className="history-actions">
                <span className={`booking-status status-${item.status}`}>
                  {getUserBookingStatusLabel(item.status)}
                </span>

                {item.status !== "cancelled" && (
                  <a
                    className="outline-button"
                    href={item.download_url}
                    target="_blank"
                    rel="noopener noreferrer"
                  >
                    Unduh Model C
                  </a>
                )}
              </div>
            </article>
          ))}
        </div>
      )}
    </section>
  );
}
