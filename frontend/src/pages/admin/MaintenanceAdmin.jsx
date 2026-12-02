import { useEffect, useState } from "react";
import { getAdminMaintenances, getAdminVehicles, deleteAdminMaintenance } from "../../services/api";
import Toast from "../../components/common/Toast";

export default function MaintenanceAdmin() {
    const [maintenances, setMaintenances] = useState([]);
    const [vehicles, setVehicles] = useState([]);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState("");
    const [showForm, setShowForm] = useState(false);
    const [toast, setToast] = useState(null);
    const [selectedMaintenance, setSelectedMaintenance] = useState(null);
    const [editingMaintenance, setEditingMaintenance] = useState(null);

    const [formData, setFormData] = useState({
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
    });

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
            const result = await getAdminVehicles();
            setVehicles(result);
        } catch (err) {
            setError(err.message || "Gagal mengambil data kendaraan.");
        }
    };

    const handleChange = (e) => {
        const { name, value, files } = e.target;

        setFormData((prev) => ({
            ...prev,
            [name]: name === "receipt" ? files[0] : value,
        }));
    };

    const handleSubmit = async (e) => {
        e.preventDefault();

        try {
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

            if (editingMaintenance) {
                payload.append("_method", "PUT");
            }

            const url = editingMaintenance
                ? `http://127.0.0.1:8000/api/vehicle-maintenances/${editingMaintenance.id}`
                : "http://127.0.0.1:8000/api/vehicle-maintenances";

            const response = await fetch(url, {
                method: "POST",
                headers: {
                    Authorization: `Bearer ${localStorage.getItem("car_pool_admin_token")}`,
                    Accept: "application/json",
                },
                body: payload,
            });

            const result = await response.json();

            if (!response.ok) {
                throw new Error(
                    result.errors
                        ? Object.values(result.errors).flat().join("\n")
                        : result.message || "Gagal menambahkan data maintenance."
                );
            }

            const isEditing = Boolean(editingMaintenance);

            setShowForm(false);
            setEditingMaintenance(null);

            setFormData({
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
            });

            await loadMaintenances();

            setToast({
                type: "success",
                message: isEditing
                    ? "Maintenance berhasil diperbarui."
                    : "Maintenance berhasil ditambahkan.",
            });
        } catch (err) {
            setToast({
                message: err.message || "Gagal menyimpan data maintenance.",
                type: "error",
            });
        }
    };

    const handleDelete = async (id) => {
        const confirmed = window.confirm(
            "Apakah kamu yakin ingin menghapus catatan maintenance ini?"
        );

        if (!confirmed) return;

        try {
            await deleteAdminMaintenance(id);

            await loadMaintenances();
            await loadVehicles();

            setToast({
                type: "success",
                message: "Data maintenance berhasil dihapus.",
            });
        } catch (error) {
            setToast({
                type: "error",
                message: error.message || "Gagal menghapus maintenance.",
            });
        }
    };

    useEffect(() => {
        loadMaintenances();
        loadVehicles();
    }, []);

    const getMaintenanceTypeLabel = (type) => {
        const labels = {
            routine_service: "Servis Rutin",
            repair: "Perbaikan",
            spare_part_replacement: "Penggantian Suku Cadang",
            other: "Lainnya",
        };

        return labels[type] || type;
    };

    const getMaintenanceStatusLabel = (status) => {
        const labels = {
            scheduled: "Dijadwalkan",
            in_progress: "Sedang Berlangsung",
            completed: "Selesai",
            cancelled: "Dibatalkan",
        };

        return labels[status] || status;
    };

    return (
        <section className="page-content maintenance-page">
            <button
                className="maintenance-add-btn"
                onClick={() => setShowForm(true)}
            >
                + Tambah Maintenance
            </button>

            {loading && <p>Memuat data maintenance...</p>}

            {error && <p className="error-message">{error}</p>}

            {!loading && !error && maintenances.length === 0 && (
                <p>Belum ada data maintenance.</p>
            )}

            {!loading && !error && maintenances.length > 0 && (
                <table className="maintenance-table">
                    <thead>
                        <tr>
                            <th>Kendaraan</th>
                            <th>Jenis Maintenance</th>
                            <th>Tanggal Mulai</th>
                            <th>Tanggal Selesai</th>
                            <th>Status</th>
                            <th>Aksi</th>
                        </tr>
                    </thead>

                    <tbody>
                        {maintenances.map((maintenance) => (
                            <tr key={maintenance.id}>
                                <td>
                                    {maintenance.vehicle?.brand || "-"}{" "}
                                    {maintenance.vehicle?.license_plate || ""}
                                </td>
                                <td>{getMaintenanceTypeLabel(maintenance.maintenance_type)}</td>
                                <td>{maintenance.start_date}</td>
                                <td>{maintenance.end_date || "-"}</td>
                                <td>{getMaintenanceStatusLabel(maintenance.status)}</td>
                                <td>
                                    <div className="maintenance-action-buttons">
                                        <button
                                            className="btn-edit"
                                            onClick={() => setSelectedMaintenance(maintenance)}
                                        >
                                            Lihat Detail
                                        </button>

                                        <button
                                            className="btn-edit"
                                            onClick={() => {
                                                setEditingMaintenance(maintenance);
                                                setFormData({
                                                    vehicle_id: maintenance.vehicle_id || "",
                                                    maintenance_type: maintenance.maintenance_type || "routine_service",
                                                    start_date: maintenance.start_date || "",
                                                    end_date: maintenance.end_date || "",
                                                    odometer: maintenance.odometer ?? "",
                                                    workshop_name: maintenance.workshop_name || "",
                                                    cost: maintenance.cost ?? "",
                                                    status: maintenance.status || "scheduled",
                                                    description: maintenance.description || "",
                                                    receipt: null,
                                                });
                                                setShowForm(true);
                                            }}
                                        >
                                            Edit
                                        </button>
                                        <button
                                            className="btn-delete"
                                            onClick={() => handleDelete(maintenance.id)}
                                        >
                                            Hapus
                                        </button>
                                    </div>
                                </td>
                            </tr>
                        ))}
                    </tbody>
                </table>
            )}

            {selectedMaintenance && (
                <div className="modal-overlay maintenance-detail-overlay">
                    <div className="modal-content maintenance-detail-content">
                        <h2>Detail Maintenance</h2>

                        <div className="maintenance-detail-list">
                            <p>
                                <strong>Kendaraan:</strong>{" "}
                                {selectedMaintenance.vehicle?.brand || "-"}{" "}
                                {selectedMaintenance.vehicle?.license_plate || ""}
                            </p>

                            <p>
                                <strong>Jenis Maintenance:</strong>{" "}
                                {getMaintenanceTypeLabel(selectedMaintenance.maintenance_type)}
                            </p>

                            <p>
                                <strong>Tanggal Mulai:</strong>{" "}
                                {selectedMaintenance.start_date || "-"}
                            </p>

                            <p>
                                <strong>Tanggal Selesai:</strong>{" "}
                                {selectedMaintenance.end_date || "-"}
                            </p>

                            <p>
                                <strong>Odometer:</strong>{" "}
                                {selectedMaintenance.odometer ?? "-"}
                            </p>

                            <p>
                                <strong>Nama Bengkel:</strong>{" "}
                                {selectedMaintenance.workshop_name || "-"}
                            </p>

                            <p>
                                <strong>Biaya:</strong>{" "}
                                {selectedMaintenance.cost
                                    ? `Rp ${Number(selectedMaintenance.cost).toLocaleString("id-ID")}`
                                    : "-"}
                            </p>

                            <p>
                                <strong>Status:</strong>{" "}
                                {getMaintenanceStatusLabel(selectedMaintenance.status)}
                            </p>

                            <p>
                                <strong>Deskripsi:</strong>{" "}
                                {selectedMaintenance.description || "-"}
                            </p>
                        </div>

                        <button
                            type="button"
                            className="btn-cancel"
                            onClick={() => setSelectedMaintenance(null)}
                        >
                            Tutup
                        </button>
                    </div>
                </div>
            )}

            {showForm && (
                <div className="modal-overlay maintenance-modal-overlay">
                    <div className="modal-content maintenance-modal-content">
                        <h2>
                            {editingMaintenance ? "Edit Maintenance" : "Tambah Maintenance"}
                        </h2>

                        <form onSubmit={handleSubmit}>
                            <label>Kendaraan</label>
                            <select
                                name="vehicle_id"
                                value={formData.vehicle_id}
                                onChange={handleChange}
                                required
                            >
                                <option value="">Pilih Kendaraan</option>
                                {vehicles.map((vehicle) => (
                                    <option key={vehicle.id} value={vehicle.id}>
                                        {vehicle.brand} - {vehicle.license_plate}
                                    </option>
                                ))}
                            </select>

                            <label>Jenis Maintenance</label>
                            <select
                                name="maintenance_type"
                                value={formData.maintenance_type}
                                onChange={handleChange}
                                required
                            >
                                <option value="routine_service">Servis Rutin</option>
                                <option value="repair">Perbaikan</option>
                                <option value="spare_part_replacement">Penggantian Suku Cadang</option>
                                <option value="other">Lainnya</option>
                            </select>

                            <label>Tanggal Mulai</label>
                            <input
                                type="date"
                                name="start_date"
                                value={formData.start_date}
                                onChange={handleChange}
                                required
                            />

                            <label>Tanggal Selesai</label>
                            <input
                                type="date"
                                name="end_date"
                                value={formData.end_date}
                                onChange={handleChange}
                            />

                            <label>Odometer (KM)</label>
                            <input
                                type="number"
                                name="odometer"
                                value={formData.odometer}
                                onChange={handleChange}
                                min="0"
                            />

                            <label>Nama Bengkel</label>
                            <input
                                type="text"
                                name="workshop_name"
                                value={formData.workshop_name}
                                onChange={handleChange}
                                placeholder="Masukkan nama bengkel"
                            />

                            <label>Biaya Maintenance</label>
                            <input
                                type="number"
                                name="cost"
                                value={formData.cost}
                                onChange={handleChange}
                                min="0"
                            />

                            <label>Status</label>
                            <select
                                name="status"
                                value={formData.status}
                                onChange={handleChange}
                            >
                                <option value="scheduled">Dijadwalkan</option>
                                <option value="in_progress">Sedang Berlangsung</option>
                                <option value="completed">Selesai</option>
                                <option value="cancelled">Dibatalkan</option>
                            </select>

                            {editingMaintenance && formData.status === "completed" && (
                                <label className="checkbox-row">
                                    <input
                                        type="checkbox"
                                        checked={Boolean(formData.activate_vehicle)}
                                        onChange={(e) =>
                                            setFormData((prev) => ({
                                                ...prev,
                                                activate_vehicle: e.target.checked,
                                            }))
                                        }
                                    />
                                    Kendaraan sudah layak — aktifkan kembali (active)
                                </label>
                            )}

                            <label>Deskripsi</label>
                            <textarea
                                name="description"
                                value={formData.description}
                                onChange={handleChange}
                                placeholder="Keterangan maintenance"
                            />

                            <label>Bukti Maintenance (PDF/JPG/PNG)</label>
                            <input
                                type="file"
                                name="receipt"
                                accept=".pdf,.jpg,.jpeg,.png"
                                onChange={handleChange}
                            />

                            <div className="form-actions">
                                <button type="button" onClick={() => setShowForm(false)}>
                                    Batal
                                </button>

                                <button type="submit">
                                    {editingMaintenance ? "Simpan Perubahan" : "Simpan Maintenance"}
                                </button>
                            </div>
                        </form>
                    </div>
                </div>
            )}

            <Toast
                message={toast?.message}
                type={toast?.type}
                onClose={() => setToast(null)}
            />

        </section>
    );
}