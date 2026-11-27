import { useEffect, useState } from "react";
import { getAdminMaintenances, getAdminVehicles } from "../../services/api";
import Toast from "../../components/common/Toast";

export default function MaintenanceAdmin() {
    const [maintenances, setMaintenances] = useState([]);
    const [vehicles, setVehicles] = useState([]);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState("");
    const [showForm, setShowForm] = useState(false);
    const [toast, setToast] = useState(null);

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
                if (value !== null && value !== "") {
                    payload.append(key, value);
                }
            });

            const response = await fetch(
                "http://127.0.0.1:8000/api/vehicle-maintenances",
                {
                    method: "POST",
                    headers: {
                        Authorization: `Bearer ${localStorage.getItem("car_pool_admin_token")}`,
                        Accept: "application/json",
                    },
                    body: payload,
                }
            );

            const result = await response.json();

            if (!response.ok) {
                throw new Error(
                    result.message || "Gagal menambahkan data maintenance."
                );
            }

            setShowForm(false);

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
                message: "Data maintenance berhasil ditambahkan!",
                type: "success",
            });
        } catch (err) {
            setToast({
                message: err.message || "Gagal menyimpan data maintenance.",
                type: "error",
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
            <span className="eyebrow">MANAJEMEN KENDARAAN</span>
            <h1 className="page-title">Maintenance Kendaraan</h1>
            <p>Kelola jadwal dan riwayat maintenance kendaraan.</p>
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
                            </tr>
                        ))}
                    </tbody>
                </table>
            )}

            {showForm && (
                <div className="modal-overlay maintenance-modal-overlay">
                    <div className="modal-content maintenance-modal-content">
                        <h2>Tambah Maintenance</h2>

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

                                <button type="submit" className="btn-primary">
                                    Simpan Maintenance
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