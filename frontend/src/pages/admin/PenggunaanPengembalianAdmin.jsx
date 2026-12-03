import { useEffect, useMemo, useState } from "react";
import { getAdminBookings, createVehicleUsage, createVehicleReturn } from "../../services/api";
import Toast from "../../components/common/Toast";
import {
    ActionButton,
    ActionGroup,
    Button,
    Card,
    DetailList,
    DetailSection,
    EmptyState,
    ErrorState,
    Field,
    FormAlert,
    FormGrid,
    FormModal,
    LoadingState,
    Modal,
    PageHeader,
    StatusBadge,
    TableWrap,
} from "../../components/common/ui";
import { formatDateTime } from "../../utils/bookingStatus";
import { formatNumber } from "../../utils/format";

function getUsage(booking) {
    return booking.vehicle_usage || booking.vehicleUsage;
}

function getVehicleReturn(usage) {
    return usage?.vehicle_return || usage?.vehicleReturn;
}

// Status operasional penggunaan (bukan status kendaraan).
function getUsageStatus(booking, usage) {
    if (booking.status === "approved") {
        return usage
            ? { label: "Sedang Digunakan", tone: "warning", group: "in_use" }
            : { label: "Siap Digunakan", tone: "info", group: "ready" };
    }

    if (booking.status === "completed") {
        return { label: "Selesai", tone: "success", group: "done" };
    }

    return { label: booking.status, tone: "neutral", group: "other" };
}

const CONDITION_LABELS = {
    baik: "Baik",
    rusak: "Rusak",
    perlu_perbaikan: "Perlu Perbaikan",
};

const FILTERS = [
    { value: "active", label: "Perlu tindakan" },
    { value: "done", label: "Selesai" },
    { value: "all", label: "Semua" },
];

function toDateTimeLocal(date) {
    const value = date ? new Date(date) : new Date();
    const offset = value.getTimezoneOffset();
    return new Date(value.getTime() - offset * 60000).toISOString().slice(0, 16);
}

export default function PenggunaanPengembalianAdmin() {
    const [bookings, setBookings] = useState([]);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState("");
    const [filter, setFilter] = useState("active");
    const [selectedBooking, setSelectedBooking] = useState(null);
    const [formError, setFormError] = useState("");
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
            setBookings(await getAdminBookings());
        } catch (err) {
            setError(err.message || "Gagal mengambil data booking.");
        } finally {
            setLoading(false);
        }
    }

    useEffect(() => {
        loadBookings();
    }, []);

    // Hanya booking yang relevan untuk operasional penggunaan.
    const rows = useMemo(
        () =>
            bookings
                .filter((booking) => ["approved", "completed"].includes(booking.status))
                .map((booking) => {
                    const usage = getUsage(booking);
                    return {
                        booking,
                        usage,
                        vehicleReturn: getVehicleReturn(usage),
                        status: getUsageStatus(booking, usage),
                    };
                }),
        [bookings]
    );

    const isActive = (row) => row.status.group === "ready" || row.status.group === "in_use";

    const counts = {
        active: rows.filter(isActive).length,
        done: rows.filter((row) => row.status.group === "done").length,
        all: rows.length,
    };

    const visibleRows = rows.filter((row) => {
        if (filter === "active") return isActive(row);
        if (filter === "done") return row.status.group === "done";
        return true;
    });

    function openUsageForm(booking) {
        setFormError("");
        setSelectedBooking(booking);
        setUsageForm({
            actual_start_datetime: toDateTimeLocal(booking.start_datetime),
            odometer_start: "",
            usage_notes: "",
        });
    }

    function openReturnForm(booking) {
        setFormError("");
        setSelectedBooking(booking);
        setReturnForm({
            actual_return_datetime: toDateTimeLocal(),
            odometer_end: "",
            vehicle_condition: "baik",
            return_notes: "",
            mark_vehicle_inactive: false,
        });
    }

    function closeForm() {
        setSelectedBooking(null);
        setFormError("");
    }

    async function handleSubmitUsage(event) {
        event.preventDefault();
        if (!selectedBooking) return;

        try {
            setSaving(true);
            setFormError("");

            await createVehicleUsage(selectedBooking.id, {
                ...usageForm,
                odometer_start: Number(usageForm.odometer_start),
            });

            setToast({ message: "Data penggunaan kendaraan berhasil disimpan.", type: "success" });
            closeForm();
            await loadBookings();
        } catch (err) {
            setFormError(err.message || "Gagal mencatat penggunaan kendaraan.");
        } finally {
            setSaving(false);
        }
    }

    async function handleSubmitReturn(event) {
        event.preventDefault();
        if (!selectedBooking) return;

        const usage = getUsage(selectedBooking);

        if (!usage) {
            setFormError("Data penggunaan kendaraan belum tersedia.");
            return;
        }

        if (Number(returnForm.odometer_end) < Number(usage.odometer_start)) {
            setFormError(`Kilometer akhir tidak boleh lebih kecil dari kilometer awal (${usage.odometer_start} km).`);
            return;
        }

        try {
            setSaving(true);
            setFormError("");

            const result = await createVehicleReturn(usage.id, {
                ...returnForm,
                odometer_end: Number(returnForm.odometer_end),
            });

            setToast({
                message: result.message || "Data pengembalian kendaraan berhasil disimpan.",
                type: "success",
            });
            closeForm();
            await loadBookings();
        } catch (err) {
            setFormError(err.message || "Gagal menyimpan data pengembalian.");
        } finally {
            setSaving(false);
        }
    }

    const selectedUsage = selectedBooking ? getUsage(selectedBooking) : null;
    const detailUsage = detailBooking ? getUsage(detailBooking) : null;
    const detailReturn = getVehicleReturn(detailUsage);

    return (
        <div className="ui-page">
            <Toast message={toast?.message} type={toast?.type} onClose={() => setToast(null)} />

            <PageHeader
                title="Penggunaan & Pengembalian"
                description="Catat kendaraan keluar (kilometer awal) dan kembali (kilometer akhir) untuk booking yang sudah disetujui."
            />

            <Card flush>
                <div className="ui-card-header">
                    <div>
                        <h2>Booking Disetujui</h2>
                        <p>Booking pending dan dibatalkan tidak ditampilkan di sini.</p>
                    </div>
                    <Button variant="secondary" icon="refresh" onClick={loadBookings} disabled={loading}>
                        Muat ulang
                    </Button>
                </div>

                <div className="ui-tabs" role="tablist">
                    {FILTERS.map((item) => (
                        <button
                            key={item.value}
                            type="button"
                            role="tab"
                            aria-selected={filter === item.value}
                            className={`ui-tab ${filter === item.value ? "active" : ""}`}
                            onClick={() => setFilter(item.value)}
                        >
                            {item.label}
                            <span>{counts[item.value]}</span>
                        </button>
                    ))}
                </div>

                {loading ? (
                    <LoadingState text="Memuat data booking..." />
                ) : error ? (
                    <ErrorState message={error} onRetry={loadBookings} />
                ) : visibleRows.length === 0 ? (
                    <EmptyState
                        icon="key"
                        title="Tidak ada data"
                        description={
                            filter === "active"
                                ? "Belum ada booking disetujui yang perlu dicatat penggunaan atau pengembaliannya."
                                : "Belum ada data pada filter ini."
                        }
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
                                    <th>Status</th>
                                    <th className="col-actions">Aksi</th>
                                </tr>
                            </thead>

                            <tbody>
                                {visibleRows.map(({ booking, usage, vehicleReturn, status }, index) => (
                                    <tr key={booking.id}>
                                        <td className="col-no">{index + 1}</td>
                                        <td className="col-nowrap">
                                            <span className="ui-code">{booking.booking_code}</span>
                                        </td>
                                        <td>
                                            <span className="ui-cell-main">{booking.borrower?.full_name || "-"}</span>
                                            <span className="ui-cell-sub">Pengemudi: {booking.driver_name || "-"}</span>
                                        </td>
                                        <td>
                                            <span className="ui-cell-main">{booking.vehicle?.brand || "-"}</span>
                                            <span className="ui-cell-sub">{booking.vehicle?.license_plate || ""}</span>
                                        </td>
                                        <td className="col-nowrap">
                                            {formatDateTime(booking.start_datetime)}
                                            <span className="ui-cell-sub">s.d. {formatDateTime(booking.end_datetime)}</span>
                                        </td>
                                        <td>
                                            <StatusBadge tone={status.tone}>{status.label}</StatusBadge>
                                        </td>
                                        <td className="col-actions">
                                            <ActionGroup>
                                                {booking.status === "approved" && !usage && (
                                                    <ActionButton variant="primary" icon="key" onClick={() => openUsageForm(booking)}>
                                                        Catat Penggunaan
                                                    </ActionButton>
                                                )}
                                                {booking.status === "approved" && usage && !vehicleReturn && (
                                                    <ActionButton variant="primary" icon="check" onClick={() => openReturnForm(booking)}>
                                                        Catat Pengembalian
                                                    </ActionButton>
                                                )}
                                                {usage && (
                                                    <ActionButton variant="detail" onClick={() => setDetailBooking(booking)}>
                                                        Rincian
                                                    </ActionButton>
                                                )}
                                            </ActionGroup>
                                        </td>
                                    </tr>
                                ))}
                            </tbody>
                        </table>
                    </TableWrap>
                )}
            </Card>

            {selectedBooking && !selectedUsage && (
                <FormModal
                    formId="usage-form"
                    title="Catat Penggunaan Kendaraan"
                    subtitle={`${selectedBooking.booking_code} · ${selectedBooking.vehicle?.brand || ""} ${selectedBooking.vehicle?.license_plate || ""}`}
                    onClose={closeForm}
                    onSubmit={handleSubmitUsage}
                    saving={saving}
                    submitLabel="Simpan Penggunaan"
                >
                    <FormAlert>{formError}</FormAlert>

                    <FormGrid>
                        <Field label="Waktu Mulai Aktual" required hint="Harus dalam rentang jadwal booking.">
                            <input
                                type="datetime-local"
                                required
                                value={usageForm.actual_start_datetime}
                                onChange={(e) => setUsageForm({ ...usageForm, actual_start_datetime: e.target.value })}
                            />
                        </Field>

                        <Field label="Kilometer Awal" required>
                            <input
                                type="number"
                                min="0"
                                required
                                value={usageForm.odometer_start}
                                onChange={(e) => setUsageForm({ ...usageForm, odometer_start: e.target.value })}
                            />
                        </Field>

                        <Field label="Catatan Penggunaan" full>
                            <textarea
                                value={usageForm.usage_notes}
                                onChange={(e) => setUsageForm({ ...usageForm, usage_notes: e.target.value })}
                                placeholder="Opsional"
                            />
                        </Field>
                    </FormGrid>
                </FormModal>
            )}

            {selectedBooking && selectedUsage && (
                <FormModal
                    formId="return-form"
                    title="Catat Pengembalian Kendaraan"
                    subtitle={`${selectedBooking.booking_code} · km awal ${formatNumber(selectedUsage.odometer_start, " km")}`}
                    onClose={closeForm}
                    onSubmit={handleSubmitReturn}
                    saving={saving}
                    submitLabel="Simpan Pengembalian"
                >
                    <FormAlert>{formError}</FormAlert>

                    <FormGrid>
                        <Field label="Waktu Pengembalian Aktual" required>
                            <input
                                type="datetime-local"
                                required
                                value={returnForm.actual_return_datetime}
                                onChange={(e) => setReturnForm({ ...returnForm, actual_return_datetime: e.target.value })}
                            />
                        </Field>

                        <Field label="Kilometer Akhir" required>
                            <input
                                type="number"
                                min={selectedUsage.odometer_start ?? 0}
                                required
                                value={returnForm.odometer_end}
                                onChange={(e) => setReturnForm({ ...returnForm, odometer_end: e.target.value })}
                            />
                        </Field>

                        <Field label="Kondisi Kendaraan" required full>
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
                                <option value="perlu_perbaikan">Perlu Perbaikan</option>
                            </select>
                        </Field>

                        <label className="ui-check">
                            <input
                                type="checkbox"
                                checked={returnForm.mark_vehicle_inactive}
                                onChange={(e) => setReturnForm({ ...returnForm, mark_vehicle_inactive: e.target.checked })}
                            />
                            <span>
                                Nonaktifkan kendaraan (tidak layak pakai)
                                <small>Kendaraan tidak bisa dibooking sampai diaktifkan kembali. Tindak lanjuti di menu Maintenance.</small>
                            </span>
                        </label>

                        <Field label="Catatan Pengembalian" full>
                            <textarea
                                value={returnForm.return_notes}
                                onChange={(e) => setReturnForm({ ...returnForm, return_notes: e.target.value })}
                                placeholder="Opsional"
                            />
                        </Field>
                    </FormGrid>
                </FormModal>
            )}

            {detailBooking && (
                <Modal
                    title="Rincian Penggunaan & Pengembalian"
                    subtitle={detailBooking.booking_code}
                    onClose={() => setDetailBooking(null)}
                    footer={
                        <Button variant="secondary" onClick={() => setDetailBooking(null)}>
                            Tutup
                        </Button>
                    }
                >
                    <DetailSection title="Data Penggunaan">
                        <DetailList
                            items={[
                                ["Kendaraan", `${detailBooking.vehicle?.brand || "-"} · ${detailBooking.vehicle?.license_plate || ""}`],
                                ["Waktu mulai aktual", formatDateTime(detailUsage?.actual_start_datetime)],
                                ["Kilometer awal", formatNumber(detailUsage?.odometer_start, " km")],
                                ["Catatan", detailUsage?.usage_notes || "-"],
                            ]}
                        />
                    </DetailSection>

                    <DetailSection title="Data Pengembalian">
                        {detailReturn ? (
                            <DetailList
                                items={[
                                    ["Waktu kembali", formatDateTime(detailReturn.actual_return_datetime)],
                                    ["Kilometer akhir", formatNumber(detailReturn.odometer_end, " km")],
                                    [
                                        "Jarak tempuh",
                                        formatNumber(
                                            Math.max(0, (detailReturn.odometer_end ?? 0) - (detailUsage?.odometer_start ?? 0)),
                                            " km"
                                        ),
                                    ],
                                    [
                                        "Kondisi",
                                        CONDITION_LABELS[detailReturn.vehicle_condition] || detailReturn.vehicle_condition || "-",
                                    ],
                                    ["Catatan", detailReturn.return_notes || "-"],
                                ]}
                            />
                        ) : (
                            <p className="ui-muted">Pengembalian kendaraan belum dicatat.</p>
                        )}
                    </DetailSection>
                </Modal>
            )}
        </div>
    );
}
