import { useEffect, useState } from "react";
import { getAdminBookings, rejectAdminBooking } from "../../services/api";

function ManajemenBookingAdmin() {
    const [bookings, setBookings] = useState([]);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState("");
    const [selectedBooking, setSelectedBooking] = useState(null);
    const [rejecting, setRejecting] = useState(false);

    useEffect(() => {
        async function fetchBookings() {
            try {
                setLoading(true);
                setError("");

                const data = await getAdminBookings();
                console.log("Data Booking:", data);
                setBookings(data);
            } catch (err) {
                setError(err.message || "Gagal mengambil data booking.");
            } finally {
                setLoading(false);
            }
        }

        fetchBookings();
    }, []);

    async function handleRejectBooking() {
        if (!selectedBooking) return;

        const confirmed = window.confirm(
            "Apakah kamu yakin ingin menolak pengajuan booking ini?"
        );

        if (!confirmed) return;

        try {
            setRejecting(true);
            setError("");

            const result = await rejectAdminBooking(selectedBooking.id);

            setBookings((items) =>
                items.map((item) =>
                    item.id === selectedBooking.id ? result.data : item
                )
            );

            setSelectedBooking(null);

            alert("Pengajuan booking berhasil ditolak.");
        } catch (err) {
            setError(err.message || "Gagal menolak booking.");
        } finally {
            setRejecting(false);
        }
    }

    return (
        <div className="page-content">
            <div className="page-header">
                <div>
                    <span className="eyebrow">MANAJEMEN BOOKING</span>
                    <h1 className="page-title">Manajemen Booking</h1>
                    <p className="page-description">
                        Kelola seluruh pengajuan peminjaman kendaraan.
                    </p>
                </div>
            </div>

            <div className="content-card">
                <div className="content-card-header">
                    <h3>Daftar Pengajuan Booking</h3>
                </div>

                {loading && <p>Memuat data booking...</p>}

                {!loading && error && (
                    <p className="error-message">{error}</p>
                )}

                {!loading && !error && bookings.length === 0 && (
                    <p>Belum ada pengajuan booking.</p>
                )}

                {!loading && !error && bookings.length > 0 && (
                    <div className="table-container">
                        <table className="data-table">
                            <thead>
                                <tr>
                                    <th>No.</th>
                                    <th>Kode Booking</th>
                                    <th>Nama Pemohon</th>
                                    <th>Kendaraan</th>
                                    <th>Nomor Polisi</th>
                                    <th>Tujuan</th>
                                    <th>Status</th>
                                    <th>Aksi</th>
                                </tr>
                            </thead>

                            <tbody>
                                {bookings.map((booking, index) => (
                                    <tr key={booking.id}>
                                        <td>{index + 1}</td>
                                        <td>{booking.booking_code}</td>
                                        <td>{booking.borrower?.full_name || "-"}</td>
                                        <td>{booking.vehicle?.brand || "-"}</td>
                                        <td>{booking.vehicle?.license_plate || "-"}</td>
                                        <td>
                                            <span className={`booking-status status-${booking.status}`}>
                                                {booking.status === "pending" && "Menunggu"}
                                                {booking.status === "rejected" && "Ditolak"}
                                                {booking.status === "completed" && "Selesai"}
                                            </span>
                                        </td>
                                        <td>{booking.destination}</td>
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
                <div className="modal-overlay">
                    <div className="modal-content">
                        <div className="modal-header">
                            <h2>Detail Booking</h2>
                            <button
                                className="btn-close"
                                onClick={() => setSelectedBooking(null)}
                            >
                                ×
                            </button>
                        </div>

                        <div className="detail-booking-content">
                            <h3>Informasi Booking</h3>
                            <p><strong>Kode Booking:</strong> {selectedBooking.booking_code}</p>
                            <p><strong>Status:</strong> {selectedBooking.status}</p>
                            <p><strong>Tujuan:</strong> {selectedBooking.destination}</p>
                            <p><strong>Keperluan:</strong> {selectedBooking.purpose}</p>

                            <h3>Data Pemohon</h3>
                            <p><strong>Nama:</strong> {selectedBooking.borrower?.full_name || "-"}</p>
                            <p><strong>NIP:</strong> {selectedBooking.borrower?.employee_number || "-"}</p>
                            <p><strong>Bagian:</strong> {selectedBooking.borrower?.department || "-"}</p>
                            <p><strong>No. Telepon:</strong> {selectedBooking.borrower?.phone_number || "-"}</p>

                            <h3>Data Kendaraan</h3>
                            <p><strong>Merek:</strong> {selectedBooking.vehicle?.brand || "-"}</p>
                            <p><strong>Nomor Polisi:</strong> {selectedBooking.vehicle?.license_plate || "-"}</p>

                            <h3>Jadwal Peminjaman</h3>
                            <p><strong>Jumlah Penumpang:</strong> {selectedBooking.passenger_count}</p>
                            <p><strong>Nama Pengemudi:</strong> {selectedBooking.driver_name || "-"}</p>
                            <p><strong>Mulai:</strong> {new Date(selectedBooking.start_datetime).toLocaleString("id-ID")}</p>
                            <p><strong>Selesai:</strong> {new Date(selectedBooking.end_datetime).toLocaleString("id-ID")}</p>
                        </div>
                        <div className="modal-footer">
                            {selectedBooking.status === "pending" && (
                                <button
                                    className="btn-delete"
                                    onClick={handleRejectBooking}
                                    disabled={rejecting}
                                >
                                    {rejecting ? "Memproses..." : "Tolak Booking"}
                                </button>
                            )}

                            <button
                                className="btn-cancel"
                                onClick={() => {
                                    setSelectedBooking(null);
                                    setAdminNotes("");
                                }}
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

export default ManajemenBookingAdmin;