
import { useEffect, useState } from "react";
import { getAdminBookings, createVehicleUsage, createVehicleReturn } from "../../services/api";
import Toast from "../../components/common/Toast";

function getUsage(booking) {
    return booking.vehicle_usage || booking.vehicleUsage;
}

function getVehicleReturn(usage) {
    return usage?.vehicle_return || usage?.vehicleReturn;
}

function getUsageStatusLabel(booking, usage) {
    if (booking.status === "approved") {
        return usage ? "Sedang Digunakan" : "Siap Digunakan";
    }

    return {
        pending: "Menunggu Persetujuan",
        cancelled: "Dibatalkan",
        completed: "Selesai",
    }[booking.status] || booking.status;
}

function formatDate(date) {
    if (!date) return "-";

    return new Date(date).toLocaleString("id-ID", {
        dateStyle: "medium",
        timeStyle: "short",
    });
}

function toDateTimeLocal(date) {
    const value = date ? new Date(date) : new Date();

    const offset = value.getTimezoneOffset();
    const localDate = new Date(value.getTime() - offset * 60000);

    return localDate.toISOString().slice(0, 16);
}

export default function PenggunaanPengembalianAdmin() {
    const [bookings, setBookings] = useState([]);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState("");
    const [selectedBooking, setSelectedBooking] = useState(null);
    const [saving, setSaving] = useState(false);
    const [detailBooking, setDetailBooking] = useState(null);
    const [toast, setToast] = useState(null);

    const [usageForm, setUsageForm] = useState({
        actual_start_datetime: "",
        odometer_start: "",
        usage_notes: "",
    });

    const [returnForm, setReturnForm] = useState({
        actual_return_datetime: "",
        odometer_end: "",
        vehicle_condition: "baik",
        return_notes: "",
        mark_vehicle_inactive: false,
    });

    async function loadBookings() {
        try {
            setLoading(true);
            setError("");

            const data = await getAdminBookings();
            setBookings(data);
        } catch (err) {
            setError(err.message || "Gagal mengambil data booking.");
        } finally {
            setLoading(false);
        }
    }

    useEffect(() => {
        loadBookings();
    }, []);

    function openUsageForm(booking) {
        setError("");
        setSelectedBooking(booking);

        setUsageForm({
            actual_start_datetime: toDateTimeLocal(
                booking.start_datetime
            ),
            odometer_start: "",
            usage_notes: "",
        });
    }

    function openReturnForm(booking) {
        const usage = getUsage(booking);

        setSelectedBooking(booking);

        setReturnForm({
            actual_return_datetime: toDateTimeLocal(),
            odometer_end: "",
            vehicle_condition: "baik",
            return_notes: "",
            mark_vehicle_inactive: false,
        });
    }

    async function handleSubmitUsage(event) {
        event.preventDefault();

        if (!selectedBooking) return;

        try {
            setSaving(true);
            setError("");

            await createVehicleUsage(selectedBooking.id, {
                ...usageForm,
                odometer_start: Number(usageForm.odometer_start),
            });

            setToast({
                message: "Data penggunaan kendaraan berhasil disimpan!",
                type: "success",
            });

            setSelectedBooking(null);
            await loadBookings();
        } catch (err) {
            setError(err.message || "Gagal mencatat penggunaan kendaraan.");
        } finally {
            setSaving(false);
        }
    }

    async function handleSubmitReturn(event) {
        event.preventDefault();

        if (!selectedBooking) return;

        const usage = getUsage(selectedBooking);

        if (!usage) {
            setError("Data penggunaan kendaraan belum tersedia.");
            return;
        }

        try {
            setSaving(true);
            setError("");

            setSaving(true);

            const result = await createVehicleReturn(usage.id, {
                ...returnForm,
                odometer_end: Number(returnForm.odometer_end),
            });

            setToast({
                message: result.message || "Data pengembalian kendaraan berhasil disimpan!",
                type: "success",
            });

            setSelectedBooking(null);
            await loadBookings();
        } catch (err) {
            setToast({
                message: err.message || "Gagal menyimpan data.",
                type: "error",
            });
        } finally {
            setSaving(false);
        }
    }

    const detailUsage = detailBooking
        ? getUsage(detailBooking)
        : null;

    const detailReturn = detailUsage
        ? getVehicleReturn(detailUsage)
        : null;

    return (
        <section className="page-content">

            {loading ? (
                <p>Memuat data booking...</p>
            ) : (
                <div className="table-container">
                    <table className="data-table">
                        <thead>
                            <tr>
                                <th>No</th>
                                <th>Kode Booking</th>
                                <th>Pemohon</th>
                                <th>Kendaraan</th>
                                <th>Nomor Polisi</th>
                                <th>Jadwal</th>
                                <th>Status</th>
                                <th>Aksi</th>
                            </tr>
                        </thead>

                        <tbody>
                            {bookings.length === 0 ? (
                                <tr>
                                    <td colSpan="8">
                                        Belum ada data booking.
                                    </td>
                                </tr>
                            ) : (
                                bookings.map((booking, index) => {
                                    const usage = getUsage(booking);
                                    const vehicleReturn = getVehicleReturn(usage);

                                    let action = "Belum tersedia";

                                    // Penggunaan hanya untuk booking approved.
                                    if (booking.status === "approved" && !usage) {
                                        action = "usage";
                                    } else if (
                                        booking.status === "approved" &&
                                        usage &&
                                        !vehicleReturn
                                    ) {
                                        action = "return";
                                    } else if (booking.status === "completed") {
                                        action = "completed";
                                    }

                                    return (
                                        <tr key={booking.id}>
                                            <td>{index + 1}</td>
                                            <td>{booking.booking_code}</td>
                                            <td>
                                                {booking.borrower?.full_name || "-"}
                                            </td>
                                            <td>
                                                {booking.vehicle?.brand || "-"}
                                            </td>
                                            <td>
                                                {booking.vehicle?.license_plate || "-"}
                                            </td>
                                            <td>
                                                {formatDate(booking.start_datetime)}
                                            </td>
                                            <td>
                                                <span className={`booking-status status-${booking.status}`}>
                                                    {getUsageStatusLabel(booking, usage)}
                                                </span>
                                            </td>
                                            <td>
                                                {action === "usage" && (
                                                    <button
                                                        className="btn-edit"
                                                        onClick={() => openUsageForm(booking)}
                                                    >
                                                        Catat Penggunaan
                                                    </button>
                                                )}

                                                {action === "return" && (
                                                    <button
                                                        className="btn-edit"
                                                        onClick={() => openReturnForm(booking)}
                                                    >
                                                        Catat Pengembalian
                                                    </button>
                                                )}

                                                {usage && (
                                                    <button
                                                        className="btn-edit"
                                                        onClick={() => setDetailBooking(booking)}
                                                    >
                                                        Lihat Rincian
                                                    </button>
                                                )}

                                                {action === "Belum tersedia" && (
                                                    <span>-</span>
                                                )}
                                            </td>
                                        </tr>
                                    );
                                })
                            )}
                        </tbody>
                    </table>
                </div>
            )}

            {selectedBooking && (
                <div className="usage-modal-overlay">
                    <div className="usage-modal-content">
                        {!getUsage(selectedBooking) ? (
                            <>
                                <h2>Catat Penggunaan Kendaraan</h2>

                                {error && (
                                    <div className="usage-error-message">
                                        {error}
                                    </div>
                                )}

                                <form onSubmit={handleSubmitUsage}>
                                    <label>Waktu Mulai Aktual</label>
                                    <input
                                        type="datetime-local"
                                        required
                                        value={usageForm.actual_start_datetime}
                                        onChange={(e) =>
                                            setUsageForm({
                                                ...usageForm,
                                                actual_start_datetime: e.target.value,
                                            })
                                        }
                                    />

                                    <label>Kilometer Awal</label>
                                    <input
                                        type="number"
                                        min="0"
                                        required
                                        value={usageForm.odometer_start}
                                        onChange={(e) =>
                                            setUsageForm({
                                                ...usageForm,
                                                odometer_start: e.target.value,
                                            })
                                        }
                                    />

                                    <label>Catatan Penggunaan</label>
                                    <textarea
                                        value={usageForm.usage_notes}
                                        onChange={(e) =>
                                            setUsageForm({
                                                ...usageForm,
                                                usage_notes: e.target.value,
                                            })
                                        }
                                    />

                                    <button type="submit" disabled={saving}>
                                        {saving ? "Menyimpan..." : "Simpan Penggunaan"}
                                    </button>

                                    <button
                                        type="button"
                                        className="outline-button"
                                        onClick={() => setSelectedBooking(null)}
                                    >
                                        Batal
                                    </button>
                                </form>
                            </>
                        ) : (
                            <>
                                <h2>Catat Pengembalian Kendaraan</h2>

                                <form onSubmit={handleSubmitReturn}>
                                    <label>Waktu Pengembalian Aktual</label>
                                    <input
                                        type="datetime-local"
                                        required
                                        value={returnForm.actual_return_datetime}
                                        onChange={(e) =>
                                            setReturnForm({
                                                ...returnForm,
                                                actual_return_datetime: e.target.value,
                                            })
                                        }
                                    />

                                    <label>Kilometer Akhir</label>
                                    <input
                                        type="number"
                                        min="0"
                                        required
                                        value={returnForm.odometer_end}
                                        onChange={(e) =>
                                            setReturnForm({
                                                ...returnForm,
                                                odometer_end: e.target.value,
                                            })
                                        }
                                    />

                                    <label>Kondisi Kendaraan</label>
                                    <select
                                        required
                                        value={returnForm.vehicle_condition}
                                        onChange={(e) =>
                                            setReturnForm({
                                                ...returnForm,
                                                vehicle_condition: e.target.value,
                                                // Usulan otomatis: kondisi tidak baik -> nonaktifkan.
                                                mark_vehicle_inactive: e.target.value !== "baik",
                                            })
                                        }
                                    >
                                        <option value="baik">Baik</option>
                                        <option value="rusak">Rusak</option>
                                        <option value="perlu_perbaikan">
                                            Perlu Perbaikan
                                        </option>
                                    </select>

                                    <label className="checkbox-row">
                                        <input
                                            type="checkbox"
                                            checked={returnForm.mark_vehicle_inactive}
                                            onChange={(e) =>
                                                setReturnForm({
                                                    ...returnForm,
                                                    mark_vehicle_inactive: e.target.checked,
                                                })
                                            }
                                        />
                                        Nonaktifkan kendaraan (tidak layak pakai, tindak lanjuti di Maintenance)
                                    </label>

                                    <label>Catatan Pengembalian</label>
                                    <textarea
                                        value={returnForm.return_notes}
                                        onChange={(e) =>
                                            setReturnForm({
                                                ...returnForm,
                                                return_notes: e.target.value,
                                            })
                                        }
                                    />

                                    <button type="submit" disabled={saving}>
                                        {saving ? "Menyimpan..." : "Simpan Pengembalian"}
                                    </button>

                                    <button
                                        type="button"
                                        className="outline-button"
                                        onClick={() => setSelectedBooking(null)}
                                    >
                                        Batal
                                    </button>
                                </form>
                            </>
                        )}
                    </div>
                </div>
            )}

            <Toast
                message={toast?.message}
                type={toast?.type}
                onClose={() => setToast(null)}
            />

            {detailBooking && (
                <div className="usage-detail-overlay">
                    <div className="usage-detail-content">
                        <h2>Rincian Penggunaan & Pengembalian</h2>

                        <div className="usage-detail-booking">
                            <span>KODE BOOKING</span>
                            <strong>{detailBooking.booking_code}</strong>
                        </div>

                        <div className="usage-detail-section">
                            <h3>Data Penggunaan</h3>

                            <div className="usage-detail-item">
                                <span>Waktu Mulai Aktual</span>
                                <strong>
                                    {formatDate(detailUsage?.actual_start_datetime)}
                                </strong>
                            </div>

                            <div className="usage-detail-item">
                                <span>Kilometer Awal</span>
                                <strong>
                                    {detailUsage?.odometer_start ?? "-"} km
                                </strong>
                            </div>

                            <div className="usage-detail-item">
                                <span>Catatan Penggunaan</span>
                                <strong>
                                    {detailUsage?.usage_notes || "-"}
                                </strong>
                            </div>
                        </div>

                        <div className="usage-detail-section">
                            <h3>Data Pengembalian</h3>

                            {detailReturn ? (
                                <>
                                    <div className="usage-detail-item">
                                        <span>Waktu Pengembalian</span>
                                        <strong>
                                            {formatDate(detailReturn.actual_return_datetime)}
                                        </strong>
                                    </div>

                                    <div className="usage-detail-item">
                                        <span>Kilometer Akhir</span>
                                        <strong>
                                            {detailReturn.odometer_end ?? "-"} km
                                        </strong>
                                    </div>

                                    <div className="usage-detail-item">
                                        <span>Kondisi Kendaraan</span>
                                        <strong>
                                            {detailReturn.vehicle_condition || "-"}
                                        </strong>
                                    </div>

                                    <div className="usage-detail-item">
                                        <span>Catatan Pengembalian</span>
                                        <strong>
                                            {detailReturn.return_notes || "-"}
                                        </strong>
                                    </div>
                                </>
                            ) : (
                                <p className="usage-detail-empty">
                                    Pengembalian kendaraan belum dicatat.
                                </p>
                            )}
                        </div>

                        <button
                            type="button"
                            onClick={() => setDetailBooking(null)}
                        >
                            Tutup
                        </button>
                    </div>
                </div>
            )}
        </section>
    );
}
