import { useEffect, useMemo, useState } from "react";
import {
    downloadBookingReport,
    getAdminBookings,
    getVehicles,
} from "../../services/api";
import BookingDetailModal from "../../components/booking/BookingDetailModal";
import Toast from "../../components/common/Toast";
import {
    formatDateTime,
    getAdminBookingStatusLabel,
} from "../../utils/bookingStatus";
import { toDateKey } from "../../utils/schedule";

const STATUS_FILTERS = [
    { value: "", label: "Semua" },
    { value: "pending", label: "Pending" },
    { value: "approved", label: "Approved" },
    { value: "cancelled", label: "Dibatalkan" },
    { value: "completed", label: "Selesai" },
];

function defaultReportRange() {
    const now = new Date();
    return {
        start_date: toDateKey(new Date(now.getFullYear(), now.getMonth(), 1)),
        end_date: toDateKey(new Date(now.getFullYear(), now.getMonth() + 1, 0)),
        vehicle_id: "",
        status: "",
    };
}

function ManajemenBookingAdmin() {
    const [bookings, setBookings] = useState([]);
    const [vehicles, setVehicles] = useState([]);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState("");
    const [statusFilter, setStatusFilter] = useState("");
    const [selectedBooking, setSelectedBooking] = useState(null);
    const [toast, setToast] = useState(null);
    const [report, setReport] = useState(defaultReportRange);
    const [downloading, setDownloading] = useState(false);

    async function fetchBookings() {
        try {
            setLoading(true);
            setError("");
            setBookings(await getAdminBookings());
        } catch (err) {
            setError(err.message || "Gagal mengambil data booking.");
        } finally {
            setLoading(false);
        }
    }

    useEffect(() => {
        fetchBookings();
        getVehicles().then(setVehicles).catch(() => setVehicles([]));
    }, []);

    const counts = useMemo(() => {
        const result = { "": bookings.length };
        bookings.forEach((booking) => {
            result[booking.status] = (result[booking.status] || 0) + 1;
        });
        return result;
    }, [bookings]);

    const visibleBookings = statusFilter
        ? bookings.filter((booking) => booking.status === statusFilter)
        : bookings;

    async function handleUpdated(updatedBooking, message) {
        setSelectedBooking(updatedBooking);
        setToast({ message, type: "success" });
        await fetchBookings();
    }

    async function handleDownloadReport(event) {
        event.preventDefault();

        try {
            setDownloading(true);
            await downloadBookingReport(report);
        } catch (err) {
            setToast({ message: err.message, type: "error" });
        } finally {
            setDownloading(false);
        }
    }

    return (
        <div className="page-content">
            <Toast
                message={toast?.message}
                type={toast?.type}
                onClose={() => setToast(null)}
            />

            <div className="content-card report-card">
                <div className="content-card-header">
                    <h3>Laporan Booking (PDF)</h3>
                </div>

                <form className="report-form" onSubmit={handleDownloadReport}>
                    <label>
                        Dari tanggal
                        <input
                            type="date"
                            required
                            value={report.start_date}
                            onChange={(e) => setReport({ ...report, start_date: e.target.value })}
                        />
                    </label>
                    <label>
                        Sampai tanggal
                        <input
                            type="date"
                            required
                            min={report.start_date}
                            value={report.end_date}
                            onChange={(e) => setReport({ ...report, end_date: e.target.value })}
                        />
                    </label>
                    <label>
                        Kendaraan
                        <select
                            value={report.vehicle_id}
                            onChange={(e) => setReport({ ...report, vehicle_id: e.target.value })}
                        >
                            <option value="">Semua kendaraan</option>
                            {vehicles.map((vehicle) => (
                                <option key={vehicle.id} value={vehicle.id}>
                                    {vehicle.brand} ({vehicle.license_plate})
                                </option>
                            ))}
                        </select>
                    </label>
                    <label>
                        Status
                        <select
                            value={report.status}
                            onChange={(e) => setReport({ ...report, status: e.target.value })}
                        >
                            {STATUS_FILTERS.map((item) => (
                                <option key={item.value} value={item.value}>
                                    {item.value ? item.label : "Semua status"}
                                </option>
                            ))}
                        </select>
                    </label>
                    <button type="submit" className="btn-primary" disabled={downloading}>
                        {downloading ? "Menyiapkan..." : "⬇ Unduh Laporan"}
                    </button>
                </form>
            </div>

            <div className="content-card">
                <div className="content-card-header">
                    <h3>Daftar Pengajuan Booking</h3>
                </div>

                <div className="status-tabs">
                    {STATUS_FILTERS.map((item) => (
                        <button
                            key={item.value}
                            type="button"
                            className={`status-tab ${statusFilter === item.value ? "active" : ""}`}
                            onClick={() => setStatusFilter(item.value)}
                        >
                            {item.label}
                            <span>{counts[item.value] || 0}</span>
                        </button>
                    ))}
                </div>

                {loading && <p>Memuat data booking...</p>}

                {!loading && error && <p className="error-message">{error}</p>}

                {!loading && !error && visibleBookings.length === 0 && (
                    <p>Belum ada pengajuan booking.</p>
                )}

                {!loading && !error && visibleBookings.length > 0 && (
                    <div className="table-container">
                        <table className="data-table">
                            <thead>
                                <tr>
                                    <th>No.</th>
                                    <th>Kode Booking</th>
                                    <th>Nama Pemohon</th>
                                    <th>Kendaraan</th>
                                    <th>Jadwal</th>
                                    <th>Tujuan</th>
                                    <th>Status</th>
                                    <th>Aksi</th>
                                </tr>
                            </thead>

                            <tbody>
                                {visibleBookings.map((booking, index) => (
                                    <tr key={booking.id}>
                                        <td>{index + 1}</td>
                                        <td>{booking.booking_code}</td>
                                        <td>{booking.borrower?.full_name || "-"}</td>
                                        <td>
                                            {booking.vehicle?.brand || "-"}
                                            <br />
                                            <small>{booking.vehicle?.license_plate || ""}</small>
                                        </td>
                                        <td>
                                            {formatDateTime(booking.start_datetime)}
                                            <br />
                                            <small>s.d. {formatDateTime(booking.end_datetime)}</small>
                                        </td>
                                        <td>{booking.destination}</td>
                                        <td>
                                            <span className={`booking-status status-${booking.status}`}>
                                                {getAdminBookingStatusLabel(booking.status)}
                                            </span>
                                        </td>
                                        <td>
                                            <button
                                                className="btn-edit"
                                                onClick={() => setSelectedBooking(booking)}
                                            >
                                                Detail
                                            </button>
                                        </td>
                                    </tr>
                                ))}
                            </tbody>
                        </table>
                    </div>
                )}
            </div>

            {selectedBooking && (
                <BookingDetailModal
                    key={`${selectedBooking.id}-${selectedBooking.status}`}
                    booking={selectedBooking}
                    onClose={() => setSelectedBooking(null)}
                    onUpdated={handleUpdated}
                />
            )}
        </div>
    );
}

export default ManajemenBookingAdmin;
