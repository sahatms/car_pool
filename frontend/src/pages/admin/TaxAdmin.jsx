import { useEffect, useMemo, useState } from "react";
import {
    getAdminTaxRecords,
    getAdminVehicles,
    createAdminTaxRecord,
    updateAdminTaxRecord,
    deleteAdminTaxRecord,
    API_URL,
} from "../../services/api";
import Toast from "../../components/common/Toast";
import {
    ActionButton,
    ActionGroup,
    Button,
    Card,
    ConfirmDeleteModal,
    DetailList,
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
import {
    TAX_TYPE_LABELS,
    formatCurrency,
    formatDate,
    getTaxReminderTone,
    toDateInput,
    vehicleName,
} from "../../utils/format";

const STORAGE_URL = API_URL.replace(/\/api$/, "/storage");

const EMPTY_FORM = {
    vehicle_id: "",
    tax_type: "pajak_kendaraan",
    due_date: "",
    notes: "",
};

const EMPTY_PAYMENT = {
    paid_date: "",
    amount: "",
    payment_proof: null,
};

export default function TaxAdmin() {
    const [taxRecords, setTaxRecords] = useState([]);
    const [vehicles, setVehicles] = useState([]);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState("");
    const [toast, setToast] = useState(null);

    const [showForm, setShowForm] = useState(false);
    const [editingTax, setEditingTax] = useState(null);
    const [formData, setFormData] = useState(EMPTY_FORM);
    const [formError, setFormError] = useState("");
    const [saving, setSaving] = useState(false);

    const [showPaymentForm, setShowPaymentForm] = useState(false);
    const [selectedPaymentTaxId, setSelectedPaymentTaxId] = useState("");
    const [paymentData, setPaymentData] = useState(EMPTY_PAYMENT);
    const [paymentError, setPaymentError] = useState("");

    const [selectedTax, setSelectedTax] = useState(null);
    const [deleteTarget, setDeleteTarget] = useState(null);
    const [deleting, setDeleting] = useState(false);
    const [deleteError, setDeleteError] = useState("");

    const loadTaxRecords = async () => {
        try {
            setLoading(true);
            setError("");
            setTaxRecords(await getAdminTaxRecords());
        } catch (err) {
            setError(err.message || "Gagal mengambil data pajak.");
        } finally {
            setLoading(false);
        }
    };

    const loadVehicles = async () => {
        try {
            setVehicles(await getAdminVehicles());
        } catch (err) {
            setError(err.message);
        }
    };

    useEffect(() => {
        loadTaxRecords();
        loadVehicles();
    }, []);

    const unpaidTaxRecords = useMemo(
        () => taxRecords.filter((record) => record.payment_status === "Belum dibayar"),
        [taxRecords]
    );

    const taxTypeLabel = (type) => TAX_TYPE_LABELS[type] || type;

    /* ---------- Tambah / edit data pajak ---------- */
    const openCreate = () => {
        setEditingTax(null);
        setFormData(EMPTY_FORM);
        setFormError("");
        setShowForm(true);
    };

    const openEdit = (record) => {
        setEditingTax(record);
        setFormData({
            vehicle_id: record.vehicle_id || "",
            tax_type: record.tax_type || "pajak_kendaraan",
            due_date: toDateInput(record.due_date),
            notes: record.notes || "",
        });
        setFormError("");
        setShowForm(true);
    };

    const closeForm = () => {
        setShowForm(false);
        setEditingTax(null);
        setFormError("");
    };

    const handleChange = (e) => {
        const { name, value } = e.target;
        setFormData((prev) => ({ ...prev, [name]: value }));
    };

    const handleSubmit = async (e) => {
        e.preventDefault();

        try {
            setSaving(true);
            setFormError("");

            const payload = new FormData();
            Object.entries(formData).forEach(([key, value]) => {
                if (value !== null && value !== "") payload.append(key, value);
            });

            const isEditing = Boolean(editingTax);

            if (isEditing) {
                await updateAdminTaxRecord(editingTax.id, payload);
            } else {
                await createAdminTaxRecord(payload);
            }

            closeForm();
            await loadTaxRecords();
            setToast({
                type: "success",
                message: isEditing ? "Data Pajak/KIR berhasil diperbarui." : "Data Pajak/KIR berhasil ditambahkan.",
            });
        } catch (err) {
            setFormError(err.message || "Gagal menyimpan data pajak/KIR.");
        } finally {
            setSaving(false);
        }
    };

    /* ---------- Pencatatan pembayaran ---------- */
    const openPayment = (record) => {
        setSelectedPaymentTaxId(record ? String(record.id) : "");
        setPaymentData({
            ...EMPTY_PAYMENT,
            amount: record?.amount ?? "",
        });
        setPaymentError("");
        setShowPaymentForm(true);
    };

    const closePayment = () => {
        setShowPaymentForm(false);
        setSelectedPaymentTaxId("");
        setPaymentError("");
    };

    const handlePaymentChange = (e) => {
        const { name, value, files } = e.target;
        setPaymentData((prev) => ({ ...prev, [name]: name === "payment_proof" ? files[0] : value }));
    };

    const handlePaymentSubmit = async (e) => {
        e.preventDefault();

        try {
            setSaving(true);
            setPaymentError("");

            const payload = new FormData();
            payload.append("paid_date", paymentData.paid_date);
            payload.append("amount", paymentData.amount);

            if (paymentData.payment_proof) {
                payload.append("payment_proof", paymentData.payment_proof);
            }

            await updateAdminTaxRecord(selectedPaymentTaxId, payload);

            closePayment();
            setPaymentData(EMPTY_PAYMENT);
            await loadTaxRecords();
            setToast({ type: "success", message: "Pembayaran berhasil dicatat." });
        } catch (err) {
            setPaymentError(err.message || "Gagal menyimpan pembayaran.");
        } finally {
            setSaving(false);
        }
    };

    /* ---------- Hapus ---------- */
    const confirmDelete = async () => {
        if (!deleteTarget) return;

        try {
            setDeleting(true);
            setDeleteError("");

            const result = await deleteAdminTaxRecord(deleteTarget.id);

            setDeleteTarget(null);
            await loadTaxRecords();
            setToast({ type: "success", message: result.message || "Data Pajak/KIR berhasil dihapus." });
        } catch (err) {
            setDeleteError(err.message || "Gagal menghapus data pajak/KIR.");
        } finally {
            setDeleting(false);
        }
    };

    const paidBadge = (record) => (
        <StatusBadge tone={record.payment_status === "Lunas" ? "success" : "warning"}>
            {record.payment_status || "-"}
        </StatusBadge>
    );

    const reminderBadge = (record) => (
        <StatusBadge tone={getTaxReminderTone(record)}>{record.reminder_status || "-"}</StatusBadge>
    );

    return (
        <div className="ui-page">
            <Toast message={toast?.message} type={toast?.type} onClose={() => setToast(null)} />

            <PageHeader
                title="Pajak & KIR"
                description="Pantau jatuh tempo pajak kendaraan dan KIR, lalu catat pembayarannya."
                actions={
                    <>
                        <Button variant="secondary" icon="money" onClick={() => openPayment(null)}>
                            Catat Pembayaran
                        </Button>
                        <Button icon="plus" onClick={openCreate}>
                            Tambah Data Pajak/KIR
                        </Button>
                    </>
                }
            />

            <Card
                flush
                title="Daftar Pajak & KIR"
                subtitle={
                    loading
                        ? "Memuat..."
                        : `${taxRecords.length} catatan · ${unpaidTaxRecords.length} belum dibayar`
                }
            >
                {loading ? (
                    <LoadingState text="Memuat data pajak dan KIR..." />
                ) : error ? (
                    <ErrorState message={error} onRetry={loadTaxRecords} />
                ) : taxRecords.length === 0 ? (
                    <EmptyState
                        icon="file"
                        title="Belum ada data pajak atau KIR"
                        description="Tambahkan jatuh tempo agar pengingat muncul di dashboard."
                        action={<Button icon="plus" onClick={openCreate}>Tambah Data Pajak/KIR</Button>}
                    />
                ) : (
                    <TableWrap>
                        <table className="ui-table">
                            <thead>
                                <tr>
                                    <th className="col-no">No</th>
                                    <th>Kendaraan</th>
                                    <th>Jenis</th>
                                    <th>Jatuh Tempo</th>
                                    <th>Tanggal Bayar</th>
                                    <th className="col-num">Nominal</th>
                                    <th>Status</th>
                                    <th>Pengingat</th>
                                    <th className="col-actions">Aksi</th>
                                </tr>
                            </thead>

                            <tbody>
                                {taxRecords.map((record, index) => (
                                    <tr key={record.id}>
                                        <td className="col-no">{index + 1}</td>
                                        <td>
                                            <span className="ui-cell-main">{record.vehicle?.brand || "-"}</span>
                                            <span className="ui-cell-sub">{record.vehicle?.license_plate || ""}</span>
                                        </td>
                                        <td className="col-nowrap">{taxTypeLabel(record.tax_type)}</td>
                                        <td className="col-nowrap">{formatDate(record.due_date)}</td>
                                        <td className="col-nowrap">{formatDate(record.paid_date)}</td>
                                        <td className="col-num">{formatCurrency(record.amount)}</td>
                                        <td>{paidBadge(record)}</td>
                                        <td>{reminderBadge(record)}</td>
                                        <td className="col-actions">
                                            <ActionGroup>
                                                {record.payment_status === "Belum dibayar" && (
                                                    <ActionButton variant="success" icon="money" onClick={() => openPayment(record)}>
                                                        Bayar
                                                    </ActionButton>
                                                )}
                                                <ActionButton variant="detail" compact onClick={() => setSelectedTax(record)}>
                                                    Detail
                                                </ActionButton>
                                                <ActionButton variant="edit" compact onClick={() => openEdit(record)}>
                                                    Edit
                                                </ActionButton>
                                                <ActionButton
                                                    variant="delete"
                                                    compact
                                                    onClick={() => {
                                                        setDeleteError("");
                                                        setDeleteTarget(record);
                                                    }}
                                                >
                                                    Hapus
                                                </ActionButton>
                                            </ActionGroup>
                                        </td>
                                    </tr>
                                ))}
                            </tbody>
                        </table>
                    </TableWrap>
                )}
            </Card>

            {selectedTax && (
                <Modal
                    title="Detail Pajak / KIR"
                    subtitle={vehicleName(selectedTax.vehicle)}
                    onClose={() => setSelectedTax(null)}
                    footer={
                        <Button variant="secondary" onClick={() => setSelectedTax(null)}>
                            Tutup
                        </Button>
                    }
                >
                    <DetailList
                        items={[
                            ["Kendaraan", vehicleName(selectedTax.vehicle)],
                            ["Jenis administrasi", taxTypeLabel(selectedTax.tax_type)],
                            ["Jatuh tempo", formatDate(selectedTax.due_date)],
                            ["Tanggal pembayaran", formatDate(selectedTax.paid_date)],
                            ["Nominal", formatCurrency(selectedTax.amount)],
                            ["Status", paidBadge(selectedTax)],
                            ["Pengingat", reminderBadge(selectedTax)],
                            ["Catatan", selectedTax.notes || "-"],
                            [
                                "Bukti pembayaran",
                                selectedTax.payment_proof_path ? (
                                    <a
                                        key="p"
                                        href={`${STORAGE_URL}/${selectedTax.payment_proof_path}`}
                                        target="_blank"
                                        rel="noopener noreferrer"
                                    >
                                        Lihat bukti pembayaran
                                    </a>
                                ) : (
                                    "Belum ada bukti"
                                ),
                            ],
                        ]}
                    />
                </Modal>
            )}

            {showPaymentForm && (
                <FormModal
                    formId="tax-payment-form"
                    title="Catat Pembayaran"
                    subtitle="Pilih data pajak/KIR yang dibayar dan lampirkan buktinya."
                    onClose={closePayment}
                    onSubmit={handlePaymentSubmit}
                    saving={saving}
                    submitLabel="Simpan Pembayaran"
                >
                    <FormAlert>{paymentError}</FormAlert>

                    <FormGrid>
                        <Field
                            label="Data Pajak / KIR"
                            required
                            full
                            error={unpaidTaxRecords.length === 0 ? "Tidak ada data Pajak/KIR yang belum dibayar." : undefined}
                        >
                            <select
                                value={selectedPaymentTaxId}
                                onChange={(e) => setSelectedPaymentTaxId(e.target.value)}
                                required
                            >
                                <option value="">Pilih data pajak / KIR</option>
                                {unpaidTaxRecords.map((record) => (
                                    <option key={record.id} value={record.id}>
                                        {vehicleName(record.vehicle)} — {taxTypeLabel(record.tax_type)} (jatuh tempo{" "}
                                        {formatDate(record.due_date)})
                                    </option>
                                ))}
                            </select>
                        </Field>

                        <Field label="Tanggal Pembayaran" required>
                            <input
                                type="date"
                                name="paid_date"
                                value={paymentData.paid_date}
                                onChange={handlePaymentChange}
                                required
                            />
                        </Field>

                        <Field label="Nominal (Rp)" required>
                            <input
                                type="number"
                                name="amount"
                                value={paymentData.amount}
                                onChange={handlePaymentChange}
                                min="0"
                                placeholder="Masukkan nominal"
                                required
                            />
                        </Field>

                        <Field label="Bukti Pembayaran" full hint="Format PDF, JPG, atau PNG.">
                            <input
                                type="file"
                                name="payment_proof"
                                accept=".pdf,.jpg,.jpeg,.png"
                                onChange={handlePaymentChange}
                            />
                        </Field>
                    </FormGrid>
                </FormModal>
            )}

            {showForm && (
                <FormModal
                    formId="tax-form"
                    title={editingTax ? "Edit Pajak / KIR" : "Tambah Pajak / KIR"}
                    subtitle={editingTax ? vehicleName(editingTax.vehicle) : "Catat jatuh tempo pajak kendaraan atau KIR."}
                    onClose={closeForm}
                    onSubmit={handleSubmit}
                    saving={saving}
                    submitLabel={editingTax ? "Simpan Perubahan" : "Simpan Data"}
                >
                    <FormAlert>{formError}</FormAlert>

                    <FormGrid>
                        <Field label="Kendaraan" required full>
                            <select name="vehicle_id" value={formData.vehicle_id} onChange={handleChange} required>
                                <option value="">Pilih kendaraan</option>
                                {vehicles.map((vehicle) => (
                                    <option key={vehicle.id} value={vehicle.id}>
                                        {vehicle.brand} - {vehicle.license_plate}
                                    </option>
                                ))}
                            </select>
                        </Field>

                        <Field label="Jenis Administrasi" required>
                            <select name="tax_type" value={formData.tax_type} onChange={handleChange} required>
                                <option value="pajak_kendaraan">Pajak Kendaraan</option>
                                <option value="KIR">KIR</option>
                            </select>
                        </Field>

                        <Field label="Tanggal Jatuh Tempo" required>
                            <input type="date" name="due_date" value={formData.due_date} onChange={handleChange} required />
                        </Field>

                        <Field label="Catatan" full>
                            <textarea
                                name="notes"
                                value={formData.notes}
                                onChange={handleChange}
                                placeholder="Tambahkan informasi jika diperlukan"
                            />
                        </Field>
                    </FormGrid>
                </FormModal>
            )}

            {deleteTarget && (
                <ConfirmDeleteModal
                    title="Hapus data Pajak/KIR?"
                    description="Catatan berikut beserta file bukti pembayarannya akan dihapus permanen."
                    details={[
                        ["Kendaraan", vehicleName(deleteTarget.vehicle)],
                        ["Jenis", taxTypeLabel(deleteTarget.tax_type)],
                        ["Jatuh tempo", formatDate(deleteTarget.due_date)],
                        ["Status", deleteTarget.payment_status],
                    ]}
                    deleting={deleting}
                    error={deleteError}
                    onConfirm={confirmDelete}
                    onClose={() => setDeleteTarget(null)}
                />
            )}
        </div>
    );
}
