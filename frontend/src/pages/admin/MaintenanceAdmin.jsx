import { useEffect, useState } from "react";
import {
    getAdminMaintenances,
    getAdminVehicles,
    deleteAdminMaintenance,
    saveAdminMaintenance,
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
    MAINTENANCE_STATUS,
    MAINTENANCE_TYPE_LABELS,
    formatCurrency,
    formatDate,
    formatNumber,
    toDateInput,
    vehicleName,
} from "../../utils/format";

const STORAGE_URL = API_URL.replace(/\/api$/, "/storage");

const EMPTY_FORM = {
    vehicle_id: "",
    maintenance_type: "routine_service",
    start_date: "",
    end_date: "",
    odometer: "",
    workshop_name: "",
    cost: "",
    status: "scheduled",
    description: "",
    receipt: null,
    activate_vehicle: false,
};

export default function MaintenanceAdmin() {
    const [maintenances, setMaintenances] = useState([]);
    const [vehicles, setVehicles] = useState([]);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState("");
    const [showForm, setShowForm] = useState(false);
    const [formData, setFormData] = useState(EMPTY_FORM);
    const [formError, setFormError] = useState("");
    const [saving, setSaving] = useState(false);
    const [toast, setToast] = useState(null);
    const [selectedMaintenance, setSelectedMaintenance] = useState(null);
    const [editingMaintenance, setEditingMaintenance] = useState(null);
    const [deleteTarget, setDeleteTarget] = useState(null);
    const [deleting, setDeleting] = useState(false);
    const [deleteError, setDeleteError] = useState("");

    const loadMaintenances = async () => {
        try {
            setLoading(true);
            setError("");

            const result = await getAdminMaintenances();
            setMaintenances(result.data || []);
        } catch (err) {
            setError(err.message || "Gagal mengambil data maintenance.");
        } finally {
            setLoading(false);
        }
    };

    const loadVehicles = async () => {
        try {
            setVehicles(await getAdminVehicles());
        } catch (err) {
            setError(err.message || "Gagal mengambil data kendaraan.");
        }
    };

    useEffect(() => {
        loadMaintenances();
        loadVehicles();
    }, []);

    const handleChange = (e) => {
        const { name, value, files, type, checked } = e.target;

        setFormData((prev) => ({
            ...prev,
            [name]: type === "file" ? files[0] : type === "checkbox" ? checked : value,
        }));
    };

    const openCreate = () => {
        setEditingMaintenance(null);
        setFormData(EMPTY_FORM);
        setFormError("");
        setShowForm(true);
    };

    const openEdit = (maintenance) => {
        setEditingMaintenance(maintenance);
        setFormData({
            vehicle_id: maintenance.vehicle_id || "",
            maintenance_type: maintenance.maintenance_type || "routine_service",
            // Tanggal dari API berformat ISO; input date butuh YYYY-MM-DD.
            start_date: toDateInput(maintenance.start_date),
            end_date: toDateInput(maintenance.end_date),
            odometer: maintenance.odometer ?? "",
            workshop_name: maintenance.workshop_name || "",
            cost: maintenance.cost ?? "",
            status: maintenance.status || "scheduled",
            description: maintenance.description || "",
            receipt: null,
            activate_vehicle: false,
        });
        setFormError("");
        setShowForm(true);
    };

    const closeForm = () => {
        setShowForm(false);
        setEditingMaintenance(null);
        setFormError("");
    };

    const handleSubmit = async (e) => {
        e.preventDefault();

        if (formData.end_date && formData.start_date && formData.end_date < formData.start_date) {
            setFormError("Tanggal selesai tidak boleh sebelum tanggal mulai.");
            return;
        }

        try {
            setSaving(true);
            setFormError("");

            const payload = new FormData();

            Object.entries(formData).forEach(([key, value]) => {
                if (key === "activate_vehicle") return;

                if (value !== null && value !== "") {
                    payload.append(key, value);
                }
            });

            // Aktifkan kembali kendaraan hanya bila admin menyatakan layak.
            if (editingMaintenance && formData.activate_vehicle) {
                payload.append("activate_vehicle", "1");
            }

            const isEditing = Boolean(editingMaintenance);
            await saveAdminMaintenance(editingMaintenance?.id, payload);

            closeForm();
            await Promise.all([loadMaintenances(), loadVehicles()]);

            setToast({
                type: "success",
                message: isEditing ? "Maintenance berhasil diperbarui." : "Maintenance berhasil ditambahkan.",
            });
        } catch (err) {
            setFormError(err.message || "Gagal menyimpan data maintenance.");
        } finally {
            setSaving(false);
        }
    };

    const confirmDelete = async () => {
        if (!deleteTarget) return;

        try {
            setDeleting(true);
            setDeleteError("");

            const result = await deleteAdminMaintenance(deleteTarget.id);

            setDeleteTarget(null);
            await Promise.all([loadMaintenances(), loadVehicles()]);
            setToast({ type: "success", message: result.message || "Data maintenance berhasil dihapus." });
        } catch (err) {
            setDeleteError(err.message || "Gagal menghapus maintenance.");
        } finally {
            setDeleting(false);
        }
    };

    const statusOf = (status) => MAINTENANCE_STATUS[status] || { label: status, tone: "neutral" };

    return (
        <div className="ui-page">
            <Toast message={toast?.message} type={toast?.type} onClose={() => setToast(null)} />

            <PageHeader
                title="Maintenance"
                description="Jadwal servis dan perbaikan kendaraan. Kendaraan yang sedang maintenance otomatis tidak dapat dibooking."
                actions={
                    <Button icon="plus" onClick={openCreate}>
                        Tambah Maintenance
                    </Button>
                }
            />

            <Card
                flush
                title="Riwayat Maintenance"
                subtitle={loading ? "Memuat..." : `${maintenances.length} catatan`}
            >
                {loading ? (
                    <LoadingState text="Memuat data maintenance..." />
                ) : error ? (
                    <ErrorState message={error} onRetry={loadMaintenances} />
                ) : maintenances.length === 0 ? (
                    <EmptyState
                        icon="wrench"
                        title="Belum ada data maintenance"
                        description="Catat jadwal servis atau perbaikan kendaraan di sini."
                        action={<Button icon="plus" onClick={openCreate}>Tambah Maintenance</Button>}
                    />
                ) : (
                    <TableWrap>
                        <table className="ui-table">
                            <thead>
                                <tr>
                                    <th className="col-no">No</th>
                                    <th>Kendaraan</th>
                                    <th>Jenis</th>
                                    <th>Jadwal</th>
                                    <th>Bengkel</th>
                                    <th className="col-num">Biaya</th>
                                    <th>Status</th>
                                    <th className="col-actions">Aksi</th>
                                </tr>
                            </thead>

                            <tbody>
                                {maintenances.map((maintenance, index) => {
                                    const status = statusOf(maintenance.status);

                                    return (
                                        <tr key={maintenance.id}>
                                            <td className="col-no">{index + 1}</td>
                                            <td>
                                                <span className="ui-cell-main">{maintenance.vehicle?.brand || "-"}</span>
                                                <span className="ui-cell-sub">{maintenance.vehicle?.license_plate || ""}</span>
                                            </td>
                                            <td className="col-nowrap">
                                                {MAINTENANCE_TYPE_LABELS[maintenance.maintenance_type] || maintenance.maintenance_type}
                                            </td>
                                            <td className="col-nowrap">
                                                {formatDate(maintenance.start_date)}
                                                <span className="ui-cell-sub">
                                                    s.d. {maintenance.end_date ? formatDate(maintenance.end_date) : "belum ditentukan"}
                                                </span>
                                            </td>
                                            <td>{maintenance.workshop_name || "-"}</td>
                                            <td className="col-num">{formatCurrency(maintenance.cost)}</td>
                                            <td><StatusBadge tone={status.tone}>{status.label}</StatusBadge></td>
                                            <td className="col-actions">
                                                <ActionGroup>
                                                    <ActionButton variant="detail" onClick={() => setSelectedMaintenance(maintenance)}>
                                                        Detail
                                                    </ActionButton>
                                                    <ActionButton variant="edit" onClick={() => openEdit(maintenance)}>
                                                        Edit
                                                    </ActionButton>
                                                    <ActionButton
                                                        variant="delete"
                                                        onClick={() => {
                                                            setDeleteError("");
                                                            setDeleteTarget(maintenance);
                                                        }}
                                                    >
                                                        Hapus
                                                    </ActionButton>
                                                </ActionGroup>
                                            </td>
                                        </tr>
                                    );
                                })}
                            </tbody>
                        </table>
                    </TableWrap>
                )}
            </Card>

            {selectedMaintenance && (
                <Modal
                    title="Detail Maintenance"
                    subtitle={vehicleName(selectedMaintenance.vehicle)}
                    onClose={() => setSelectedMaintenance(null)}
                    footer={
                        <>
                            <Button variant="secondary" onClick={() => setSelectedMaintenance(null)}>
                                Tutup
                            </Button>
                            <Button
                                variant="soft"
                                icon="edit"
                                onClick={() => {
                                    const target = selectedMaintenance;
                                    setSelectedMaintenance(null);
                                    openEdit(target);
                                }}
                            >
                                Edit
                            </Button>
                        </>
                    }
                >
                    <DetailList
                        items={[
                            ["Kendaraan", vehicleName(selectedMaintenance.vehicle)],
                            ["Jenis maintenance", MAINTENANCE_TYPE_LABELS[selectedMaintenance.maintenance_type] || selectedMaintenance.maintenance_type],
                            ["Status", <StatusBadge key="s" tone={statusOf(selectedMaintenance.status).tone}>{statusOf(selectedMaintenance.status).label}</StatusBadge>],
                            ["Tanggal mulai", formatDate(selectedMaintenance.start_date)],
                            ["Tanggal selesai", formatDate(selectedMaintenance.end_date)],
                            ["Odometer", formatNumber(selectedMaintenance.odometer, " km")],
                            ["Bengkel", selectedMaintenance.workshop_name || "-"],
                            ["Biaya", formatCurrency(selectedMaintenance.cost)],
                            ["Deskripsi", selectedMaintenance.description || "-"],
                            [
                                "Bukti",
                                selectedMaintenance.receipt_path ? (
                                    <a
                                        key="r"
                                        href={`${STORAGE_URL}/${selectedMaintenance.receipt_path}`}
                                        target="_blank"
                                        rel="noopener noreferrer"
                                    >
                                        Lihat bukti maintenance
                                    </a>
                                ) : (
                                    "Belum ada bukti"
                                ),
                            ],
                        ]}
                    />
                </Modal>
            )}

            {showForm && (
                <FormModal
                    formId="maintenance-form"
                    title={editingMaintenance ? "Edit Maintenance" : "Tambah Maintenance"}
                    subtitle={editingMaintenance ? vehicleName(editingMaintenance.vehicle) : "Catat jadwal servis atau perbaikan."}
                    onClose={closeForm}
                    onSubmit={handleSubmit}
                    saving={saving}
                    submitLabel={editingMaintenance ? "Simpan Perubahan" : "Simpan Maintenance"}
                    size="lg"
                >
                    <FormAlert>{formError}</FormAlert>

                    <FormGrid>
                        <Field label="Kendaraan" required>
                            <select name="vehicle_id" value={formData.vehicle_id} onChange={handleChange} required>
                                <option value="">Pilih kendaraan</option>
                                {vehicles.map((vehicle) => (
                                    <option key={vehicle.id} value={vehicle.id}>
                                        {vehicle.brand} - {vehicle.license_plate}
                                    </option>
                                ))}
                            </select>
                        </Field>

                        <Field label="Jenis Maintenance" required>
                            <select name="maintenance_type" value={formData.maintenance_type} onChange={handleChange} required>
                                <option value="routine_service">Servis Rutin</option>
                                <option value="repair">Perbaikan</option>
                                <option value="spare_part_replacement">Penggantian Suku Cadang</option>
                                <option value="other">Lainnya</option>
                            </select>
                        </Field>

                        <Field label="Tanggal Mulai" required>
                            <input type="date" name="start_date" value={formData.start_date} onChange={handleChange} required />
                        </Field>

                        <Field label="Tanggal Selesai" hint="Kosongkan jika belum diketahui.">
                            <input
                                type="date"
                                name="end_date"
                                value={formData.end_date}
                                min={formData.start_date || undefined}
                                onChange={handleChange}
                            />
                        </Field>

                        <Field label="Status" required>
                            <select name="status" value={formData.status} onChange={handleChange}>
                                <option value="scheduled">Dijadwalkan</option>
                                <option value="in_progress">Sedang Berlangsung</option>
                                <option value="completed">Selesai</option>
                                <option value="cancelled">Dibatalkan</option>
                            </select>
                        </Field>

                        <Field label="Odometer (km)">
                            <input type="number" name="odometer" value={formData.odometer} onChange={handleChange} min="0" />
                        </Field>

                        <Field label="Nama Bengkel">
                            <input
                                type="text"
                                name="workshop_name"
                                value={formData.workshop_name}
                                onChange={handleChange}
                                placeholder="Masukkan nama bengkel"
                            />
                        </Field>

                        <Field label="Biaya (Rp)">
                            <input type="number" name="cost" value={formData.cost} onChange={handleChange} min="0" />
                        </Field>

                        {editingMaintenance && formData.status === "completed" && (
                            <label className="ui-check">
                                <input
                                    type="checkbox"
                                    name="activate_vehicle"
                                    checked={Boolean(formData.activate_vehicle)}
                                    onChange={handleChange}
                                />
                                <span>
                                    Kendaraan sudah layak — aktifkan kembali
                                    <small>Kendaraan tidak diaktifkan otomatis. Centang bila sudah layak dipakai.</small>
                                </span>
                            </label>
                        )}

                        <Field label="Deskripsi" full>
                            <textarea
                                name="description"
                                value={formData.description}
                                onChange={handleChange}
                                placeholder="Keterangan pekerjaan maintenance"
                            />
                        </Field>

                        <Field label="Bukti Maintenance" full hint="Format PDF, JPG, atau PNG.">
                            <input type="file" name="receipt" accept=".pdf,.jpg,.jpeg,.png" onChange={handleChange} />
                        </Field>
                    </FormGrid>
                </FormModal>
            )}

            {deleteTarget && (
                <ConfirmDeleteModal
                    title="Hapus catatan maintenance?"
                    description="Catatan maintenance berikut beserta file buktinya akan dihapus permanen."
                    details={[
                        ["Kendaraan", vehicleName(deleteTarget.vehicle)],
                        ["Jenis", MAINTENANCE_TYPE_LABELS[deleteTarget.maintenance_type] || deleteTarget.maintenance_type],
                        ["Tanggal mulai", formatDate(deleteTarget.start_date)],
                        ["Status", statusOf(deleteTarget.status).label],
                    ]}
                    note="Status kendaraan tidak diaktifkan otomatis setelah penghapusan. Tindakan ini tidak dapat dibatalkan."
                    deleting={deleting}
                    error={deleteError}
                    onConfirm={confirmDelete}
                    onClose={() => setDeleteTarget(null)}
                />
            )}
        </div>
    );
}
