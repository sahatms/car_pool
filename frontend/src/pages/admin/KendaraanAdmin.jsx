import { useEffect, useState } from "react";
import { getAdminVehicles, createVehicle, updateVehicle, deleteVehicle } from "../../services/api";
import Toast from "../../components/common/Toast";
import {
    ActionButton,
    ActionGroup,
    Button,
    Card,
    ConfirmDeleteModal,
    EmptyState,
    ErrorState,
    Field,
    FormAlert,
    FormGrid,
    FormModal,
    LoadingState,
    PageHeader,
    StatusBadge,
    TableWrap,
} from "../../components/common/ui";
import { OWNERSHIP_LABELS, VEHICLE_STATUS, VEHICLE_TYPE_LABELS } from "../../utils/format";

const EMPTY_FORM = {
    vehicle_type: "4_wheels",
    vehicle_category: "",
    brand: "",
    license_plate: "",
    registered_owner: "",
    ownership_status: "company_owned",
    status: "active",
};

function KendaraanAdmin() {
    const [vehicles, setVehicles] = useState([]);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState("");
    const [showForm, setShowForm] = useState(false);
    const [editingVehicle, setEditingVehicle] = useState(null);
    const [formData, setFormData] = useState(EMPTY_FORM);
    const [formError, setFormError] = useState("");
    const [saving, setSaving] = useState(false);
    const [toast, setToast] = useState(null);
    const [deleteTarget, setDeleteTarget] = useState(null);
    const [deleting, setDeleting] = useState(false);
    const [deleteError, setDeleteError] = useState("");

    const fetchVehicles = async () => {
        try {
            setLoading(true);
            setError("");

            const data = await getAdminVehicles();
            setVehicles(data);
        } catch (err) {
            setError(err.message || "Gagal mengambil data kendaraan.");
        } finally {
            setLoading(false);
        }
    };

    useEffect(() => {
        fetchVehicles();
    }, []);

    const updateField = (name) => (event) =>
        setFormData((prev) => ({ ...prev, [name]: event.target.value }));

    const openCreate = () => {
        setEditingVehicle(null);
        setFormData(EMPTY_FORM);
        setFormError("");
        setShowForm(true);
    };

    const handleEdit = (vehicle) => {
        setEditingVehicle(vehicle);
        setFormData({
            vehicle_type: vehicle.vehicle_type || "4_wheels",
            vehicle_category: vehicle.vehicle_category || "",
            brand: vehicle.brand || "",
            license_plate: vehicle.license_plate || "",
            registered_owner: vehicle.registered_owner || "",
            ownership_status: vehicle.ownership_status || "company_owned",
            status: vehicle.status || "active",
        });
        setFormError("");
        setShowForm(true);
    };

    const closeForm = () => {
        setShowForm(false);
        setEditingVehicle(null);
        setFormError("");
    };

    const handleSubmit = async (event) => {
        event.preventDefault();

        try {
            setSaving(true);
            setFormError("");

            if (editingVehicle) {
                const result = await updateVehicle(editingVehicle.id, formData);

                // Pesan backend memuat peringatan bila masih ada booking mendatang.
                setToast({
                    message: result.message || "Kendaraan berhasil diperbarui.",
                    type: result.affected_bookings > 0 ? "error" : "success",
                });
            } else {
                // Status kendaraan baru ditentukan backend (default active).
                const payload = { ...formData };
                delete payload.status;
                await createVehicle(payload);

                setToast({ message: "Kendaraan berhasil ditambahkan.", type: "success" });
            }

            closeForm();
            await fetchVehicles();
        } catch (err) {
            setFormError(err.message || "Gagal menyimpan data kendaraan.");
        } finally {
            setSaving(false);
        }
    };

    const confirmDelete = async () => {
        if (!deleteTarget) return;

        try {
            setDeleting(true);
            setDeleteError("");

            const result = await deleteVehicle(deleteTarget.id);

            setToast({ message: result.message || "Kendaraan berhasil dihapus.", type: "success" });
            setDeleteTarget(null);
            await fetchVehicles();
        } catch (err) {
            // Backend menolak bila kendaraan punya riwayat booking/maintenance.
            setDeleteError(err.message || "Gagal menghapus kendaraan.");
        } finally {
            setDeleting(false);
        }
    };

    return (
        <div className="ui-page">
            <Toast message={toast?.message} type={toast?.type} onClose={() => setToast(null)} />

            <PageHeader
                title="Kendaraan"
                description="Kelola data armada kendaraan operasional dan status ketersediaannya."
                actions={
                    <Button icon="plus" onClick={openCreate}>
                        Tambah Kendaraan
                    </Button>
                }
            />

            <Card
                flush
                title="Daftar Kendaraan"
                subtitle={loading ? "Memuat..." : `${vehicles.length} kendaraan terdaftar`}
            >
                {loading ? (
                    <LoadingState text="Memuat data kendaraan..." />
                ) : error ? (
                    <ErrorState message={error} onRetry={fetchVehicles} />
                ) : vehicles.length === 0 ? (
                    <EmptyState
                        icon="car"
                        title="Belum ada kendaraan"
                        description="Tambahkan kendaraan pertama agar dapat dibooking."
                        action={<Button icon="plus" onClick={openCreate}>Tambah Kendaraan</Button>}
                    />
                ) : (
                    <TableWrap>
                        <table className="ui-table">
                            <thead>
                                <tr>
                                    <th className="col-no">No</th>
                                    <th>Kendaraan</th>
                                    <th>Nomor Polisi</th>
                                    <th>Jenis</th>
                                    <th>Kepemilikan</th>
                                    <th>Status</th>
                                    <th className="col-actions">Aksi</th>
                                </tr>
                            </thead>

                            <tbody>
                                {vehicles.map((vehicle, index) => {
                                    const status = VEHICLE_STATUS[vehicle.status];

                                    return (
                                        <tr key={vehicle.id}>
                                            <td className="col-no">{index + 1}</td>
                                            <td>
                                                <span className="ui-cell-main">{vehicle.brand}</span>
                                                <span className="ui-cell-sub">{vehicle.vehicle_category}</span>
                                            </td>
                                            <td className="col-nowrap">{vehicle.license_plate}</td>
                                            <td className="col-nowrap">
                                                {VEHICLE_TYPE_LABELS[vehicle.vehicle_type] || vehicle.vehicle_type}
                                            </td>
                                            <td className="col-nowrap">
                                                {OWNERSHIP_LABELS[vehicle.ownership_status] || vehicle.ownership_status}
                                            </td>
                                            <td>
                                                <StatusBadge tone={status?.tone}>
                                                    {status?.label || vehicle.status}
                                                </StatusBadge>
                                            </td>
                                            <td className="col-actions">
                                                <ActionGroup>
                                                    <ActionButton variant="edit" onClick={() => handleEdit(vehicle)}>
                                                        Edit
                                                    </ActionButton>
                                                    <ActionButton
                                                        variant="delete"
                                                        onClick={() => {
                                                            setDeleteError("");
                                                            setDeleteTarget(vehicle);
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

            {showForm && (
                <FormModal
                    formId="vehicle-form"
                    title={editingVehicle ? "Edit Kendaraan" : "Tambah Kendaraan"}
                    subtitle={
                        editingVehicle
                            ? `${editingVehicle.brand} · ${editingVehicle.license_plate}`
                            : "Lengkapi data kendaraan operasional."
                    }
                    onClose={closeForm}
                    onSubmit={handleSubmit}
                    saving={saving}
                    submitLabel={editingVehicle ? "Simpan Perubahan" : "Simpan Kendaraan"}
                >
                    <FormAlert>{formError}</FormAlert>

                    <FormGrid>
                        <Field label="Jenis Kendaraan" required>
                            <select value={formData.vehicle_type} onChange={updateField("vehicle_type")} required>
                                <option value="2_wheels">2 Roda</option>
                                <option value="4_wheels">4 Roda</option>
                                <option value="6_wheels">6 Roda</option>
                            </select>
                        </Field>

                        <Field label="Kategori Kendaraan" required>
                            <input
                                type="text"
                                placeholder="Contoh: Mobil operasional"
                                value={formData.vehicle_category}
                                onChange={updateField("vehicle_category")}
                                required
                            />
                        </Field>

                        <Field label="Merek Kendaraan" required>
                            <input
                                type="text"
                                placeholder="Contoh: Toyota Avanza"
                                value={formData.brand}
                                onChange={updateField("brand")}
                                required
                            />
                        </Field>

                        <Field label="Nomor Polisi" required>
                            <input
                                type="text"
                                placeholder="Contoh: DK 1234 ABC"
                                value={formData.license_plate}
                                onChange={updateField("license_plate")}
                                required
                            />
                        </Field>

                        <Field label="Pemilik Terdaftar" required>
                            <input
                                type="text"
                                placeholder="Nama pemilik kendaraan"
                                value={formData.registered_owner}
                                onChange={updateField("registered_owner")}
                                required
                            />
                        </Field>

                        <Field label="Status Kepemilikan" required>
                            <select value={formData.ownership_status} onChange={updateField("ownership_status")} required>
                                <option value="company_owned">Milik Perusahaan</option>
                                <option value="rented">Sewa</option>
                                <option value="borrowed">Pinjam</option>
                            </select>
                        </Field>

                        {editingVehicle && (
                            <Field
                                label="Status Kendaraan"
                                full
                                hint="Kendaraan tidak tersedia tidak dapat dibooking. Booking yang sudah ada tetap tersimpan."
                            >
                                <select value={formData.status} onChange={updateField("status")}>
                                    <option value="active">Tersedia (active)</option>
                                    <option value="inactive">Tidak Tersedia (inactive)</option>
                                </select>
                            </Field>
                        )}
                    </FormGrid>
                </FormModal>
            )}

            {deleteTarget && (
                <ConfirmDeleteModal
                    title="Hapus kendaraan?"
                    description="Kendaraan berikut akan dihapus dari daftar armada dan tidak bisa dipilih lagi untuk booking."
                    details={[
                        ["Kendaraan", deleteTarget.brand],
                        ["Nomor polisi", deleteTarget.license_plate],
                        ["Kategori", deleteTarget.vehicle_category],
                    ]}
                    note="Kendaraan yang sudah memiliki riwayat booking atau maintenance tidak dapat dihapus."
                    deleting={deleting}
                    error={deleteError}
                    onConfirm={confirmDelete}
                    onClose={() => setDeleteTarget(null)}
                />
            )}
        </div>
    );
}

export default KendaraanAdmin;
