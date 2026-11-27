
import { useEffect, useState } from "react";
import { getVehicles, getAdminBookings, getAdminTaxRecords } from "../../services/api";

function formatDate(date) {
    if (!date) return "-";

    return new Date(date).toLocaleDateString("id-ID", {
        day: "2-digit",
        month: "short",
        year: "numeric",
    });
}

function formatDateTime(date) {
    if (!date) return "-";

    return new Date(date).toLocaleString("id-ID", {
        day: "2-digit",
        month: "short",
        year: "numeric",
        hour: "2-digit",
        minute: "2-digit",
    });
}

export default function DashboardAdmin() {
    const [vehicles, setVehicles] = useState([]);
    const [bookings, setBookings] = useState([]);
    const [taxRecords, setTaxRecords] = useState([]);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState("");
    const [selectedBooking, setSelectedBooking] = useState(null);

    useEffect(() => {
        async function fetchDashboardData() {
            try {
                setLoading(true);
                setError("");

                const [vehicleData, bookingData, taxData] = await Promise.all([
                    getVehicles(),
                    getAdminBookings(),
                    getAdminTaxRecords(),
                ]);

                setVehicles(vehicleData);
                setBookings(bookingData);
                setTaxRecords(taxData);
            } catch (err) {
                setError(err.message || "Gagal mengambil data Dashboard.");
            } finally {
                setLoading(false);
            }
        }

        fetchDashboardData();
    }, []);

    const totalVehicles = vehicles.length;

    const availableVehicles = vehicles.filter(
        (vehicle) => vehicle.status === "active"
    ).length;

    const bookedVehicles = vehicles.filter(
        (vehicle) => vehicle.status === "booked"
    ).length;

    const inactiveVehicles = vehicles.filter(
        (vehicle) => vehicle.status === "inactive"
    ).length;

    const pendingBookings = bookings.filter(
        (booking) => booking.status === "pending"
    ).length;

    const unpaidTaxes = taxRecords.filter(
        (record) => record.paid_date === null
    );

    const recentBookings = bookings.slice(0, 5);

    return (
        <div className="dashboard-admin">
            <div className="dashboard-welcome">
                <div>
                    <h1>Dashboard</h1>
                    <p>Ringkasan informasi dan aktivitas kendaraan operasional.</p>
                </div>
                <div className="dashboard-date">
                    {new Date().toLocaleDateString("id-ID", {
                        weekday: "long",
                        day: "numeric",
                        month: "long",
                        year: "numeric",
                    })}
                </div>
            </div>

            {error && (
                <div className="dashboard-error">
                    {error}
                </div>
            )}

            {loading ? (
                <div className="dashboard-loading">
                    Memuat data Dashboard...
                </div>
            ) : (
                <>
                    <div className="dashboard-stat-grid">
                        <div className="dashboard-stat-card">
                            <div className="stat-icon blue">🚘</div>
                            <div>
                                <span>Total Kendaraan</span>
                                <h2>{totalVehicles}</h2>
                            </div>
                        </div>

                        <div className="dashboard-stat-card">
                            <div className="stat-icon green">✓</div>
                            <div>
                                <span>Kendaraan Tersedia</span>
                                <h2>{availableVehicles}</h2>
                            </div>
                        </div>

                        <div className="dashboard-stat-card">
                            <div className="stat-icon orange">🔑</div>
                            <div>
                                <span>Sedang Dipinjam</span>
                                <h2>{bookedVehicles}</h2>
                            </div>
                        </div>

                        <div className="dashboard-stat-card">
                            <div className="stat-icon red">!</div>
                            <div>
                                <span>Kendaraan Tidak Aktif</span>
                                <h2>{inactiveVehicles}</h2>
                            </div>
                        </div>
                    </div>

                    <div className="dashboard-stat-grid dashboard-secondary-stats">
                        <div className="dashboard-stat-card">
                            <div className="stat-icon purple">📋</div>
                            <div>
                                <span>Total Booking</span>
                                <h2>{bookings.length}</h2>
                            </div>
                        </div>

                        <div className="dashboard-stat-card">
                            <div className="stat-icon orange">⏳</div>
                            <div>
                                <span>Booking Menunggu</span>
                                <h2>{pendingBookings}</h2>
                            </div>
                        </div>

                        <div className="dashboard-stat-card">
                            <div className="stat-icon red">📄</div>
                            <div>
                                <span>Pajak Belum Dibayar</span>
                                <h2>{unpaidTaxes.length}</h2>
                            </div>
                        </div>
                    </div>

                    <div className="dashboard-panel">
                        <div className="dashboard-panel-heading">
                            <div>
                                <h3>Booking Terbaru</h3>
                                <p>Lima pengajuan booking terakhir.</p>
                            </div>
                        </div>

                        <div className="dashboard-table-wrapper">
                            <table className="dashboard-table">
                                <thead>
                                    <tr>
                                        <th>Kode Booking</th>
                                        <th>Peminjam</th>
                                        <th>Kendaraan</th>
                                        <th>Tanggal Pengajuan</th>
                                        <th>Aksi</th>
                                    </tr>
                                </thead>

                                <tbody>
                                    {recentBookings.length === 0 ? (
                                        <tr>
                                            <td colSpan="5" className="dashboard-empty">
                                                Belum ada data booking.
                                            </td>
                                        </tr>
                                    ) : (
                                        recentBookings.map((booking) => (
                                            <tr key={booking.id}>
                                                <td>{booking.booking_code || "-"}</td>

                                                <td>
                                                    {booking.borrower?.full_name || "-"}
                                                </td>

                                                <td>
                                                    {booking.vehicle?.brand || "-"}
                                                    <small>
                                                        {booking.vehicle?.license_plate || ""}
                                                    </small>
                                                </td>

                                                <td>{formatDateTime(booking.created_at)}</td>

                                                <td>
                                                    <button
                                                        type="button"
                                                        className="btn-booking-detail"
                                                        onClick={() => setSelectedBooking(booking)}
                                                    >
                                                        Detail
                                                    </button>
                                                </td>
                                            </tr>
                                        ))
                                    )}
                                </tbody>
                            </table>
                        </div>
                    </div>

                    <div className="dashboard-panel">
                        <div className="dashboard-panel-heading">
                            <div>
                                <h3>Pengingat Pajak Kendaraan</h3>
                                <p>Catatan pajak yang belum memiliki tanggal pembayaran.</p>
                            </div>
                        </div>

                        <div className="dashboard-table-wrapper">
                            <table className="dashboard-table">
                                <thead>
                                    <tr>
                                        <th>Kendaraan</th>
                                        <th>Nomor Polisi</th>
                                        <th>Jenis Pajak</th>
                                        <th>Jatuh Tempo</th>
                                        <th>Pengingat</th>
                                    </tr>
                                </thead>

                                <tbody>
                                    {unpaidTaxes.length === 0 ? (
                                        <tr>
                                            <td colSpan="5" className="dashboard-empty">
                                                Tidak ada catatan pajak yang belum dibayar.
                                            </td>
                                        </tr>
                                    ) : (
                                        unpaidTaxes.map((record) => (
                                            <tr key={record.id}>
                                                <td>{record.vehicle?.brand || "-"}</td>
                                                <td>{record.vehicle?.license_plate || "-"}</td>
                                                <td>{record.tax_type}</td>
                                                <td>{formatDate(record.due_date)}</td>
                                                <td>
                                                    <span
                                                        className={`tax-reminder ${record.days_remaining < 0
                                                            ? "overdue"
                                                            : record.days_remaining <= 30
                                                                ? "warning"
                                                                : "normal"
                                                            }`}
                                                    >
                                                        {record.reminder_status}
                                                    </span>
                                                </td>
                                            </tr>
                                        ))
                                    )}
                                </tbody>
                            </table>
                        </div>
                    </div>
                </>
            )}
            {selectedBooking && (
                <div className="booking-modal-overlay">
                    <div className="booking-modal">
                        <div className="booking-modal-header">
                            <div>
                                <h2>Detail Booking</h2>
                                <p>Informasi lengkap pengajuan peminjaman kendaraan.</p>
                            </div>

                            <button
                                type="button"
                                className="booking-modal-close"
                                onClick={() => setSelectedBooking(null)}
                            >
                                &times;
                            </button>
                        </div>

                        <div className="booking-modal-body">
                            <div className="booking-detail-item">
                                <span>Kode Booking</span>
                                <strong>{selectedBooking.booking_code || "-"}</strong>
                            </div>

                            <div className="booking-detail-item">
                                <span>Nama Peminjam</span>
                                <strong>{selectedBooking.borrower?.full_name || "-"}</strong>
                            </div>

                            <div className="booking-detail-item">
                                <span>Kendaraan</span>
                                <strong>{selectedBooking.vehicle?.brand || "-"}</strong>
                            </div>

                            <div className="booking-detail-item">
                                <span>Nomor Polisi</span>
                                <strong>{selectedBooking.vehicle?.license_plate || "-"}</strong>
                            </div>

                            <div className="booking-detail-item">
                                <span>Waktu Mulai</span>
                                <strong>{formatDateTime(selectedBooking.start_datetime)}</strong>
                            </div>

                            <div className="booking-detail-item">
                                <span>Waktu Selesai</span>
                                <strong>{formatDateTime(selectedBooking.end_datetime)}</strong>
                            </div>

                            <div className="booking-detail-item">
                                <span>Tujuan</span>
                                <strong>{selectedBooking.destination || "-"}</strong>
                            </div>

                            <div className="booking-detail-item">
                                <span>Keperluan</span>
                                <strong>{selectedBooking.purpose || "-"}</strong>
                            </div>

                            <div className="booking-detail-item">
                                <span>Jumlah Penumpang</span>
                                <strong>{selectedBooking.passenger_count ?? "-"}</strong>
                            </div>

                            <div className="booking-detail-item">
                                <span>Nama Pengemudi</span>
                                <strong>{selectedBooking.driver_name || "-"}</strong>
                            </div>

                            <div className="booking-detail-item">
                                <span>Catatan Admin</span>
                                <strong>{selectedBooking.admin_notes || "-"}</strong>
                            </div>
                        </div>

                        <div className="booking-modal-footer">
                            <button
                                type="button"
                                onClick={() => setSelectedBooking(null)}
                            >
                                Tutup
                            </button>
                        </div>
                    </div>
                </div>
            )}
        </div>
    );
}

