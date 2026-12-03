import { useCallback, useEffect, useState } from "react";
import { getVehicles, getAdminBookings, getAdminTaxRecords } from "../../services/api";
import BookingDetailModal from "../../components/booking/BookingDetailModal";
import Toast from "../../components/common/Toast";
import Icon from "../../components/common/Icon";
import {
    ActionButton,
    Button,
    Card,
    EmptyState,
    ErrorState,
    LoadingState,
    PageHeader,
    StatusBadge,
    TableWrap,
} from "../../components/common/ui";
import { formatDateTime, getAdminBookingStatusLabel } from "../../utils/bookingStatus";
import {
    BOOKING_STATUS_TONES,
    TAX_TYPE_LABELS,
    formatDate,
    getTaxReminderTone,
} from "../../utils/format";

function StatCard({ icon, tone, label, value, onClick }) {
    return (
        <button type="button" className="ui-stat" onClick={onClick} title={`Buka ${label}`}>
            <span className={`ui-stat-icon is-${tone}`}>
                <Icon name={icon} size={22} />
            </span>
            <span className="ui-stat-body">
                <span className="ui-stat-label">{label}</span>
                <span className="ui-stat-value">{value}</span>
            </span>
            <Icon name="chevronRight" size={16} className="ui-stat-arrow" />
        </button>
    );
}

export default function DashboardAdmin({ onNavigate = () => {} }) {
    const [vehicles, setVehicles] = useState([]);
    const [bookings, setBookings] = useState([]);
    const [taxRecords, setTaxRecords] = useState([]);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState("");
    const [selectedBooking, setSelectedBooking] = useState(null);
    const [toast, setToast] = useState(null);

    const fetchDashboardData = useCallback(async () => {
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
    }, []);

    useEffect(() => {
        fetchDashboardData();
    }, [fetchDashboardData]);

    const countVehicles = (status) => vehicles.filter((vehicle) => vehicle.status === status).length;
    const countBookings = (status) => bookings.filter((booking) => booking.status === status).length;

    // Kendaraan sedang dipakai = booking approved yang sudah dicatat
    // penggunaannya tetapi belum dikembalikan (bukan status kendaraan).
    const inUseBookings = bookings.filter((booking) => {
        const usage = booking.vehicle_usage || booking.vehicleUsage;
        const vehicleReturn = usage?.vehicle_return || usage?.vehicleReturn;
        return booking.status === "approved" && usage && !vehicleReturn;
    }).length;

    const pendingList = bookings.filter((booking) => booking.status === "pending");

    const unpaidTaxes = taxRecords
        .filter((record) => !record.paid_date)
        .sort((a, b) => new Date(a.due_date) - new Date(b.due_date));

    const recentBookings = bookings.slice(0, 6);

    const today = new Date().toLocaleDateString("id-ID", {
        weekday: "long",
        day: "numeric",
        month: "long",
        year: "numeric",
    });

    const stats = [
        { icon: "car", tone: "info", label: "Total Kendaraan", value: vehicles.length, page: "vehicles" },
        { icon: "check", tone: "success", label: "Kendaraan Tersedia", value: countVehicles("active"), page: "vehicles" },
        { icon: "alert", tone: "danger", label: "Kendaraan Tidak Aktif", value: countVehicles("inactive"), page: "vehicles" },
        { icon: "key", tone: "warning", label: "Sedang Digunakan", value: inUseBookings, page: "usage" },
        { icon: "clock", tone: "warning", label: "Menunggu Persetujuan", value: pendingList.length, page: "bookings" },
        { icon: "check", tone: "info", label: "Booking Sudah di-ACC", value: countBookings("approved"), page: "bookings" },
        { icon: "clipboard", tone: "neutral", label: "Total Booking", value: bookings.length, page: "bookings" },
        { icon: "file", tone: "danger", label: "Pajak/KIR Belum Dibayar", value: unpaidTaxes.length, page: "tax" },
    ];

    return (
        <div className="ui-page">
            <Toast message={toast?.message} type={toast?.type} onClose={() => setToast(null)} />

            <PageHeader
                title="Dashboard"
                description={today}
                actions={
                    <Button variant="secondary" icon="refresh" onClick={fetchDashboardData} disabled={loading}>
                        Muat ulang
                    </Button>
                }
            />

            {loading && bookings.length === 0 ? (
                <Card>
                    <LoadingState text="Memuat data dashboard..." />
                </Card>
            ) : error ? (
                <Card>
                    <ErrorState message={error} onRetry={fetchDashboardData} />
                </Card>
            ) : (
                <>
                    <div className="ui-stat-grid">
                        {stats.map((stat) => (
                            <StatCard key={stat.label} {...stat} onClick={() => onNavigate(stat.page)} />
                        ))}
                    </div>

                    <div className="ui-dashboard-grid">
                        <Card
                            flush
                            title="Menunggu Persetujuan"
                            subtitle="Pengajuan terbaru yang perlu ditinjau admin."
                            actions={
                                <button type="button" className="ui-link-btn" onClick={() => onNavigate("bookings")}>
                                    Lihat semua
                                </button>
                            }
                        >
                            {pendingList.length === 0 ? (
                                <EmptyState icon="check" title="Semua pengajuan sudah ditinjau" />
                            ) : (
                                <TableWrap>
                                    <table className="ui-table">
                                        <thead>
                                            <tr>
                                                <th>Pemohon</th>
                                                <th>Kendaraan</th>
                                                <th>Jadwal</th>
                                                <th className="col-actions">Aksi</th>
                                            </tr>
                                        </thead>
                                        <tbody>
                                            {pendingList.slice(0, 5).map((booking) => (
                                                <tr key={booking.id}>
                                                    <td>
                                                        <span className="ui-cell-main">{booking.borrower?.full_name || "-"}</span>
                                                        <span className="ui-cell-sub ui-code">{booking.booking_code}</span>
                                                    </td>
                                                    <td>
                                                        <span className="ui-cell-main">{booking.vehicle?.brand || "-"}</span>
                                                        <span className="ui-cell-sub">{booking.vehicle?.license_plate || ""}</span>
                                                    </td>
                                                    <td className="col-nowrap">{formatDateTime(booking.start_datetime)}</td>
                                                    <td className="col-actions">
                                                        <ActionButton
                                                            variant="primary"
                                                            icon="check"
                                                            onClick={() => setSelectedBooking(booking)}
                                                        >
                                                            Tinjau
                                                        </ActionButton>
                                                    </td>
                                                </tr>
                                            ))}
                                        </tbody>
                                    </table>
                                </TableWrap>
                            )}
                        </Card>

                        <Card
                            flush
                            title="Pengingat Pajak & KIR"
                            subtitle="Belum dibayar, diurutkan dari jatuh tempo terdekat."
                            actions={
                                <button type="button" className="ui-link-btn" onClick={() => onNavigate("tax")}>
                                    Kelola
                                </button>
                            }
                        >
                            {unpaidTaxes.length === 0 ? (
                                <EmptyState icon="check" title="Tidak ada tagihan tertunda" />
                            ) : (
                                <ul className="ui-list">
                                    {unpaidTaxes.slice(0, 5).map((record) => (
                                        <li key={record.id}>
                                            <div>
                                                <span className="ui-cell-main">
                                                    {record.vehicle?.brand || "-"} · {record.vehicle?.license_plate || ""}
                                                </span>
                                                <span className="ui-cell-sub">
                                                    {TAX_TYPE_LABELS[record.tax_type] || record.tax_type} · jatuh tempo{" "}
                                                    {formatDate(record.due_date)}
                                                </span>
                                            </div>
                                            <StatusBadge tone={getTaxReminderTone(record)}>
                                                {record.reminder_status || "-"}
                                            </StatusBadge>
                                        </li>
                                    ))}
                                </ul>
                            )}
                        </Card>
                    </div>

                    <Card
                        flush
                        title="Booking Terbaru"
                        subtitle="Enam pengajuan booking terakhir."
                        actions={
                            <button type="button" className="ui-link-btn" onClick={() => onNavigate("bookings")}>
                                Buka Manajemen Booking
                            </button>
                        }
                    >
                        {recentBookings.length === 0 ? (
                            <EmptyState icon="clipboard" title="Belum ada data booking" />
                        ) : (
                            <TableWrap>
                                <table className="ui-table">
                                    <thead>
                                        <tr>
                                            <th>Kode Booking</th>
                                            <th>Pemohon</th>
                                            <th>Kendaraan</th>
                                            <th>Diajukan</th>
                                            <th>Status</th>
                                            <th className="col-actions">Aksi</th>
                                        </tr>
                                    </thead>
                                    <tbody>
                                        {recentBookings.map((booking) => (
                                            <tr key={booking.id}>
                                                <td className="col-nowrap"><span className="ui-code">{booking.booking_code}</span></td>
                                                <td>{booking.borrower?.full_name || "-"}</td>
                                                <td>
                                                    <span className="ui-cell-main">{booking.vehicle?.brand || "-"}</span>
                                                    <span className="ui-cell-sub">{booking.vehicle?.license_plate || ""}</span>
                                                </td>
                                                <td className="col-nowrap">{formatDateTime(booking.created_at)}</td>
                                                <td>
                                                    <StatusBadge tone={BOOKING_STATUS_TONES[booking.status]}>
                                                        {getAdminBookingStatusLabel(booking.status)}
                                                    </StatusBadge>
                                                </td>
                                                <td className="col-actions">
                                                    <ActionButton variant="detail" onClick={() => setSelectedBooking(booking)}>
                                                        Detail
                                                    </ActionButton>
                                                </td>
                                            </tr>
                                        ))}
                                    </tbody>
                                </table>
                            </TableWrap>
                        )}
                    </Card>
                </>
            )}

            {selectedBooking && (
                <BookingDetailModal
                    key={`${selectedBooking.id}-${selectedBooking.status}`}
                    booking={selectedBooking}
                    onClose={() => setSelectedBooking(null)}
                    onUpdated={(updated, message) => {
                        setSelectedBooking(updated);
                        setToast({ message, type: "success" });
                        fetchDashboardData();
                    }}
                />
            )}
        </div>
    );
}
