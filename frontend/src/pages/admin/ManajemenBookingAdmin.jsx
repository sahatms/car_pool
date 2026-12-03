import { useEffect, useMemo, useState } from "react";
import { downloadBookingReport, getAdminBookings, getVehicles } from "../../services/api";
import BookingDetailModal from "../../components/booking/BookingDetailModal";
import Toast from "../../components/common/Toast";
import {
    ActionButton,
    Button,
    Card,
    EmptyState,
    ErrorState,
    Field,
    LoadingState,
    PageHeader,
    StatusBadge,
    TableWrap,
} from "../../components/common/ui";
import { formatDateTime, getAdminBookingStatusLabel } from "../../utils/bookingStatus";
import { BOOKING_STATUS_TONES } from "../../utils/format";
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

    const updateReport = (name) => (event) => setReport({ ...report, [name]: event.target.value });

    return (
        <div className="ui-page">
            <Toast message={toast?.message} type={toast?.type} onClose={() => setToast(null)} />

            <PageHeader
                title="Manajemen Booking"
                description="Tinjau pengajuan, setujui setelah dokumen Model C diterima, atau batalkan bila ada kesalahan. Booking tidak dihapus agar riwayat tetap tersimpan."
            />

            <Card flush>
                <div className="ui-card-header">
                    <div>
                        <h2>Daftar Pengajuan Booking</h2>
                        <p>{loading ? "Memuat..." : `${visibleBookings.length} dari ${bookings.length} booking`}</p>
                    </div>
                    <Button variant="secondary" icon="refresh" onClick={fetchBookings} disabled={loading}>
                        Muat ulang
                    </Button>
                </div>

                <div className="ui-tabs" role="tablist">
                    {STATUS_FILTERS.map((item) => (
                        <button
                            key={item.value}
                            type="button"
                            role="tab"
                            aria-selected={statusFilter === item.value}
                            className={`ui-tab ${statusFilter === item.value ? "active" : ""}`}
                            onClick={() => setStatusFilter(item.value)}
                        >
                            {item.label}
                            <span>{counts[item.value] || 0}</span>
                        </button>
                    ))}
                </div>

                {loading ? (
                    <LoadingState text="Memuat data booking..." />
                ) : error ? (
                    <ErrorState message={error} onRetry={fetchBookings} />
                ) : visibleBookings.length === 0 ? (
                    <EmptyState
                        icon="clipboard"
                        title="Tidak ada booking"
                        description={statusFilter ? "Tidak ada booking dengan status ini." : "Belum ada pengajuan booking."}
                    />
                ) : (
                    <TableWrap>
                        <table className="ui-table">
                            <thead>
                                <tr>
                                    <th className="col-no">No</th>
                                    <th>Kode Booking</th>
                                    <th>Pemohon</th>
                                    <th>Kendaraan</th>
                                    <th>Jadwal</th>
                                    <th>Tujuan</th>
                                    <th>Status</th>
                                    <th className="col-actions">Aksi</th>
                                </tr>
                            </thead>

                            <tbody>
                                {visibleBookings.map((booking, index) => (
                                    <tr key={booking.id}>
                                        <td className="col-no">{index + 1}</td>
                                        <td className="col-nowrap"><span className="ui-code">{booking.booking_code}</span></td>
                                        <td>
                                            <span className="ui-cell-main">{booking.borrower?.full_name || "-"}</span>
                                            <span className="ui-cell-sub">{booking.borrower?.department || ""}</span>
                                        </td>
                                        <td>
                                            <span className="ui-cell-main">{booking.vehicle?.brand || "-"}</span>
                                            <span className="ui-cell-sub">{booking.vehicle?.license_plate || ""}</span>
                                        </td>
                                        <td className="col-nowrap">
                                            {formatDateTime(booking.start_datetime)}
                                            <span className="ui-cell-sub">s.d. {formatDateTime(booking.end_datetime)}</span>
                                        </td>
                                        <td>{booking.destination}</td>
                                        <td>
                                            <StatusBadge tone={BOOKING_STATUS_TONES[booking.status]}>
                                                {getAdminBookingStatusLabel(booking.status)}
                                            </StatusBadge>
                                        </td>
                                        <td className="col-actions">
                                            <ActionButton
                                                variant={booking.status === "pending" ? "primary" : "detail"}
                                                icon={booking.status === "pending" ? "check" : "eye"}
                                                onClick={() => setSelectedBooking(booking)}
                                            >
                                                {booking.status === "pending" ? "Tinjau" : "Detail"}
                                            </ActionButton>
                                        </td>
                                    </tr>
                                ))}
                            </tbody>
                        </table>
                    </TableWrap>
                )}
            </Card>

            <Card title="Laporan Booking (PDF)" subtitle="Unduh rekap booking per periode untuk arsip atau rapat.">
                <form className="ui-filter-grid" onSubmit={handleDownloadReport}>
                    <Field label="Dari tanggal" required>
                        <input type="date" required value={report.start_date} onChange={updateReport("start_date")} />
                    </Field>
                    <Field label="Sampai tanggal" required>
                        <input
                            type="date"
                            required
                            min={report.start_date}
                            value={report.end_date}
                            onChange={updateReport("end_date")}
                        />
                    </Field>
                    <Field label="Kendaraan">
                        <select value={report.vehicle_id} onChange={updateReport("vehicle_id")}>
                            <option value="">Semua kendaraan</option>
                            {vehicles.map((vehicle) => (
                                <option key={vehicle.id} value={vehicle.id}>
                                    {vehicle.brand} ({vehicle.license_plate})
                                </option>
                            ))}
                        </select>
                    </Field>
                    <Field label="Status">
                        <select value={report.status} onChange={updateReport("status")}>
                            {STATUS_FILTERS.map((item) => (
                                <option key={item.value} value={item.value}>
                                    {item.value ? item.label : "Semua status"}
                                </option>
                            ))}
                        </select>
                    </Field>
                    <Button type="submit" icon="download" disabled={downloading}>
                        {downloading ? "Menyiapkan..." : "Unduh Laporan"}
                    </Button>
                </form>
            </Card>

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
