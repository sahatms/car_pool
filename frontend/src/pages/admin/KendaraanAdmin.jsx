import { useEffect, useState } from "react";
import { getAdminVehicles, createVehicle, updateVehicle, deleteVehicle } from "../../services/api";
import Toast from "../../components/common/Toast";

function KendaraanAdmin() {
    const getOwnershipLabel = (status) => {
        const labels = {
            company_owned: "Milik Perusahaan",
            rented: "Sewa",
            borrowed: "Pinjam",
        };

        return labels[status] || status;
    };
    const [vehicles, setVehicles] = useState([]);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState("");
    const [showForm, setShowForm] = useState(false);
    const [editingVehicle, setEditingVehicle] = useState(null);
    const [formData, setFormData] = useState({
        vehicle_type: "4_wheels",
        vehicle_category: "",
        brand: "",
        license_plate: "",
        registered_owner: "",
        ownership_status: "company_owned",
    });
    const [saving, setSaving] = useState(false);
    const [toast, setToast] = useState(null);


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

        setShowForm(true);
    };

    const handleDelete = async (id) => {
        const confirmDelete = window.confirm(
            "Apakah Anda yakin ingin menghapus kendaraan ini?"
        );

        if (!confirmDelete) return;

        try {
            await deleteVehicle(id);

            setToast({
                message: "Kendaraan berhasil dihapus!",
                type: "success",
            });

            await fetchVehicles();
        } catch (err) {
            setToast({
                message: err.message || "Gagal menghapus kendaraan.",
                type: "error",
            });
        }
    };

    const handleSubmit = async (event) => {
        event.preventDefault();

        try {
            setSaving(true);
            setError("");

            if (editingVehicle) {
                const result = await updateVehicle(editingVehicle.id, formData);

                // Pesan backend memuat peringatan bila masih ada booking mendatang.
                setToast({
                    message: result.message || "Kendaraan berhasil diperbarui!",
                    type: result.affected_bookings > 0 ? "error" : "success",
                });
            } else {
                await createVehicle(formData);

                setToast({
                    message: "Kendaraan berhasil ditambahkan!",
                    type: "success",
                });
            }

            setFormData({
                vehicle_type: "4_wheels",
                vehicle_category: "",
                brand: "",
                license_plate: "",
                registered_owner: "",
                ownership_status: "company_owned",
                status: "active",
            });

            setEditingVehicle(null);
            setShowForm(false);

            await fetchVehicles();

        } catch (err) {
            setToast({
                message: err.message || "Gagal menyimpan data kendaraan.",
                type: "error",
            });
        } finally {
            setSaving(false);
        }
    };

    useEffect(() => {
        fetchVehicles();
    }, []);

    const getStatusLabel = (status) => {
        const labels = {
            active: "Tersedia",
            inactive: "Tidak Tersedia",
        };

        return labels[status] || status;
    };

    return (
        <div className="page-content">
            <Toast
                message={toast?.message}
                type={toast?.type}
                onClose={() => setToast(null)}
            />
            <div className="page-header">
                <button
                    className="btn-primary"
                    onClick={() => setShowForm(true)}
                >
                    + Tambah Kendaraan
                </button>
            </div>

            {showForm && (
                <div className="content-card vehicle-form-card">
                    <div className="content-card-header">
                        <h3>Tambah Kendaraan</h3>
                    </div>

                    <form onSubmit={handleSubmit} className="vehicle-form">
                        <div className="form-group">
                            <label>Jenis Kendaraan</label>
                            <select
                                value={formData.vehicle_type}
                                onChange={(e) =>
                                    setFormData({
                                        ...formData,
                                        vehicle_type: e.target.value,
                                    })
                                }
                                required
                            >
                                <option value="2_wheels">2 Roda</option>
                                <option value="4_wheels">4 Roda</option>
                                <option value="6_wheels">6 Roda</option>
                            </select>
                        </div>

                        <div className="form-group">
                            <label>Kategori Kendaraan</label>
                            <input
                                type="text"
                                placeholder="Contoh: Mobil operasional"
                                value={formData.vehicle_category}
                                onChange={(e) =>
                                    setFormData({
                                        ...formData,
                                        vehicle_category: e.target.value,
                                    })
                                }
                                required
                            />
                        </div>

                        <div className="form-group">
                            <label>Merek Kendaraan</label>
                            <input
                                type="text"
                                placeholder="Contoh: Toyota Avanza"
                                value={formData.brand}
                                onChange={(e) =>
                                    setFormData({
                                        ...formData,
                                        brand: e.target.value,
                                    })
                                }
                                required
                            />
                        </div>

                        <div className="form-group">
                            <label>Nomor Polisi</label>
                            <input
                                type="text"
                                placeholder="Contoh: DK 1234 ABC"
                                value={formData.license_plate}
                                onChange={(e) =>
                                    setFormData({
                                        ...formData,
                                        license_plate: e.target.value,
                                    })
                                }
                                required
                            />
                        </div>

                        <div className="form-group">
                            <label>Pemilik Terdaftar</label>
                            <input
                                type="text"
                                placeholder="Nama pemilik kendaraan"
                                value={formData.registered_owner}
                                onChange={(e) =>
                                    setFormData({
                                        ...formData,
                                        registered_owner: e.target.value,
                                    })
                                }
                                required
                            />
                        </div>

                        <div className="form-group">
                            <label>Status Kepemilikan</label>
                            <select
                                value={formData.ownership_status}
                                onChange={(e) =>
                                    setFormData({
                                        ...formData,
                                        ownership_status: e.target.value,
                                    })
                                }
                                required
                            >
                                <option value="company_owned">Milik Perusahaan</option>
                                <option value="rented">Sewa</option>
                                <option value="borrowed">Pinjam</option>
                            </select>
                        </div>

                        {editingVehicle && (
                            <div className="form-group">
                                <label>Status Kendaraan</label>
                                <select
                                    value={formData.status}
                                    onChange={(e) =>
                                        setFormData({
                                            ...formData,
                                            status: e.target.value,
                                        })
                                    }
                                >
                                    <option value="active">Tersedia (active)</option>
                                    <option value="inactive">Tidak Tersedia (inactive)</option>
                                </select>
                            </div>
                        )}

                        <div className="vehicle-form-actions">
                            <button
                                type="button"
                                className="btn-cancel"
                                onClick={() => setShowForm(false)}
                            >
                                Batal
                            </button>

                            <button
                                type="submit"
                                className="btn-primary"
                                disabled={saving}
                            >
                                {saving ? "Menyimpan..." : "Simpan Kendaraan"}
                            </button>
                        </div>
                    </form>
                </div>
            )}

            <div className="content-card">
                <div className="content-card-header">
                    <h3>Daftar Kendaraan</h3>
                    <span>{vehicles.length} kendaraan</span>
                </div>

                {loading ? (
                    <p className="empty-message">Memuat data kendaraan...</p>
                ) : error ? (
                    <div className="error-message">
                        {error}
                        <button onClick={fetchVehicles}>Coba Lagi</button>
                    </div>
                ) : vehicles.length === 0 ? (
                    <p className="empty-message">Belum ada data kendaraan.</p>
                ) : (
                    <div className="table-responsive">
                        <table className="data-table">
                            <thead>
                                <tr>
                                    <th>No.</th>
                                    <th>Jenis Kendaraan</th>
                                    <th>Merek</th>
                                    <th>Nomor Polisi</th>
                                    <th>Kepemilikan</th>
                                    <th>Status</th>
                                    <th>Aksi</th>
                                </tr>
                            </thead>

                            <tbody>
                                {vehicles.map((vehicle, index) => (
                                    <tr key={vehicle.id}>
                                        <td>{index + 1}</td>
                                        <td>{vehicle.vehicle_category}</td>
                                        <td>{vehicle.brand}</td>
                                        <td>{vehicle.license_plate}</td>
                                        <td>{getOwnershipLabel(vehicle.ownership_status)}</td>
                                        <td>{getStatusLabel(vehicle.status)}</td>
                                        <td>
                                            <button
                                                className="btn-edit"
                                                onClick={() => handleEdit(vehicle)}
                                            >
                                                Edit
                                            </button>

                                            <button
                                                className="btn-delete"
                                                onClick={() => handleDelete(vehicle.id)}
                                            >
                                                Hapus
                                            </button>
                                        </td>
                                    </tr>
                                ))}
                            </tbody>
                        </table>
                    </div>
                )}
            </div>
        </div>
    );
}

export default KendaraanAdmin;