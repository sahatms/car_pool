import { useEffect, useState } from "react";
import {
    getAdminTaxRecords,
    getAdminVehicles,
    createAdminTaxRecord,
    updateAdminTaxRecord,
} from "../../services/api";
import Toast from "../../components/common/Toast";

export default function TaxAdmin() {
    const [taxRecords, setTaxRecords] = useState([]);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState("");
    const [vehicles, setVehicles] = useState([]);
    const [showForm, setShowForm] = useState(false);
    const [toast, setToast] = useState(null);
    const [selectedTax, setSelectedTax] = useState(null);
    const [showPaymentForm, setShowPaymentForm] = useState(false);
    const [paymentData, setPaymentData] = useState({
        paid_date: "",
        amount: "",
        payment_proof: null,
    });
    const [selectedPaymentTaxId, setSelectedPaymentTaxId] = useState("");
    const [editingTax, setEditingTax] = useState(null);

    const [formData, setFormData] = useState({
        vehicle_id: "",
        tax_type: "pajak_kendaraan",
        due_date: "",
        paid_date: "",
        amount: "",
        payment_proof: null,
        notes: "",
    });

    const loadVehicles = async () => {
        try {
            const result = await getAdminVehicles();
            setVehicles(result);
        } catch (error) {
            setError(error.message);
        }
    };

    const handleChange = (e) => {
        const { name, value, files } = e.target;

        setFormData((prev) => ({
            ...prev,
            [name]: name === "payment_proof" ? files[0] : value,
        }));
    };

    const handleEdit = (record) => {
        setEditingTax(record);

        setFormData({
            vehicle_id: record.vehicle_id || "",
            tax_type: record.tax_type || "pajak_kendaraan",
            due_date: record.due_date || "",
            paid_date: "",
            amount: "",
            payment_proof: null,
            notes: record.notes || "",
        });

        setShowForm(true);
    };

    const handlePaymentChange = (e) => {
        const { name, value, files } = e.target;

        setPaymentData((prev) => ({
            ...prev,
            [name]: name === "payment_proof" ? files[0] : value,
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

            if (editingTax) {
                await updateAdminTaxRecord(editingTax.id, payload);
            } else {
                await createAdminTaxRecord(payload);
            }

            setShowForm(false);

            setFormData({
                vehicle_id: "",
                tax_type: "pajak_kendaraan",
                due_date: "",
                paid_date: "",
                amount: "",
                payment_proof: null,
                notes: "",
            });

            await loadTaxRecords();

            setToast({
                type: "success",
                message: editingTax
                    ? "Data Pajak/KIR berhasil diperbarui."
                    : "Catatan Pajak/KIR berhasil ditambahkan.",
            });

            setEditingTax(null);
        } catch (error) {
            setToast({
                type: "error",
                message: error.message || "Gagal menambahkan catatan pajak/KIR.",
            });
        }
    };

    const handlePaymentSubmit = async (e) => {
        e.preventDefault();

        try {
            const payload = new FormData();

            payload.append("paid_date", paymentData.paid_date);
            payload.append("amount", paymentData.amount);

            if (paymentData.payment_proof) {
                payload.append("payment_proof", paymentData.payment_proof);
            }

            await updateAdminTaxRecord(selectedPaymentTaxId, payload);

            setShowPaymentForm(false);
            setSelectedPaymentTaxId("");

            setPaymentData({
                paid_date: "",
                amount: "",
                payment_proof: null,
            });

            await loadTaxRecords();

            setToast({
                type: "success",
                message: "Pembayaran berhasil dicatat.",
            });
        } catch (error) {
            setToast({
                type: "error",
                message: error.message || "Gagal menyimpan pembayaran.",
            });
        }
    };

    const loadTaxRecords = async () => {
        try {
            setLoading(true);
            setError("");

            const result = await getAdminTaxRecords();
            setTaxRecords(result);
        } catch (error) {
            setError(error.message);
        } finally {
            setLoading(false);
        }
    };

    useEffect(() => {
        loadTaxRecords();
        loadVehicles();
    }, []);

    const getTaxTypeLabel = (type) => {
        return type === "pajak_kendaraan"
            ? "Pajak Kendaraan"
            : type === "KIR"
                ? "KIR"
                : type;
    };

    const unpaidTaxRecords = taxRecords.filter(
        (record) => record.payment_status === "Belum dibayar"
    );

    return (
        <section className="page-content tax-page">
            <div className="tax-header">
                <button
                    className="tax-add-btn"
                    onClick={() => setShowForm(true)}
                >
                    + Tambah Data Pajak/KIR
                </button>

                <button
                    className="tax-payment-btn"
                    onClick={() => setShowPaymentForm(true)}
                >
                    + Tambah Pembayaran
                </button>
            </div>

            {loading && <p>Memuat data pajak dan KIR...</p>}

            {error && <p className="error-message">{error}</p>}

            {!loading && !error && taxRecords.length === 0 && (
                <p>Belum ada data pajak dan KIR.</p>
            )}

            {!loading && !error && taxRecords.length > 0 && (
                <div className="tax-table-wrapper">
                    <table className="tax-table">
                        <thead>
                            <tr>
                                <th>Kendaraan</th>
                                <th>Jenis</th>
                                <th>Jatuh Tempo</th>
                                <th>Tanggal Bayar</th>
                                <th>Nominal</th>
                                <th>Status</th>
                                <th>Pengingat</th>
                                <th>Aksi</th>
                            </tr>
                        </thead>

                        <tbody>
                            {taxRecords.map((record) => (
                                <tr key={record.id}>
                                    <td>
                                        {record.vehicle?.brand || "-"}{" "}
                                        {record.vehicle?.license_plate || ""}
                                    </td>
                                    <td>{getTaxTypeLabel(record.tax_type)}</td>
                                    <td>{record.due_date || "-"}</td>
                                    <td>{record.paid_date || "-"}</td>
                                    <td>
                                        {record.amount
                                            ? `Rp ${Number(record.amount).toLocaleString("id-ID")}`
                                            : "-"}
                                    </td>
                                    <td>{record.payment_status || "-"}</td>
                                    <td>{record.reminder_status || "-"}</td>
                                    <td>
                                        <button
                                            className="btn-detail"
                                            onClick={() => setSelectedTax(record)}
                                        >
                                            Detail
                                        </button>

                                        <button
                                            className="btn-edit"
                                            onClick={() => handleEdit(record)}
                                        >
                                            Edit
                                        </button>
                                    </td>
                                </tr>
                            ))}
                        </tbody>
                    </table>
                </div>
            )}

            {selectedTax && (
                <div className="modal-overlay">
                    <div className="modal-content">
                        <h2>Detail Pajak / KIR</h2>

                        <div className="maintenance-detail-list">
                            <p>
                                <strong>Kendaraan:</strong>{" "}
                                {selectedTax.vehicle?.brand || "-"}{" "}
                                {selectedTax.vehicle?.license_plate || ""}
                            </p>

                            <p>
                                <strong>Jenis Administrasi:</strong>{" "}
                                {getTaxTypeLabel(selectedTax.tax_type)}
                            </p>

                            <p>
                                <strong>Tanggal Jatuh Tempo:</strong>{" "}
                                {selectedTax.due_date || "-"}
                            </p>

                            <p>
                                <strong>Tanggal Pembayaran:</strong>{" "}
                                {selectedTax.paid_date || "-"}
                            </p>

                            <p>
                                <strong>Nominal:</strong>{" "}
                                {selectedTax.amount
                                    ? `Rp ${Number(selectedTax.amount).toLocaleString("id-ID")}`
                                    : "-"}
                            </p>

                            <p>
                                <strong>Status:</strong>{" "}
                                {selectedTax.payment_status || "-"}
                            </p>

                            <p>
                                <strong>Pengingat:</strong>{" "}
                                {selectedTax.reminder_status || "-"}
                            </p>

                            <p>
                                <strong>Catatan:</strong>{" "}
                                {selectedTax.notes || "-"}
                            </p>

                            <p>
                                <strong>Bukti Pembayaran:</strong>{" "}
                                {selectedTax.payment_proof_path ? (
                                    <a
                                        href={`http://127.0.0.1:8000/storage/${selectedTax.payment_proof_path}`}
                                        target="_blank"
                                        rel="noopener noreferrer"
                                    >
                                        Lihat Bukti Pembayaran
                                    </a>
                                ) : (
                                    "Belum ada bukti"
                                )}
                            </p>
                        </div>

                        <div className="form-actions">
                            <button
                                type="button"
                                onClick={() => setSelectedTax(null)}
                            >
                                Tutup
                            </button>
                        </div>
                    </div>
                </div>
            )}

            {showPaymentForm && (
                <div className="modal-overlay">
                    <div className="modal-content">
                        <h2>Tambah Pembayaran</h2>

                        <form onSubmit={handlePaymentSubmit}>
                            <div className="form-group">
                                <label>Pilih Data Pajak / KIR</label>

                                <select
                                    value={selectedPaymentTaxId}
                                    onChange={(e) =>
                                        setSelectedPaymentTaxId(e.target.value)
                                    }
                                    required
                                >
                                    <option value="">Pilih Data Pajak / KIR</option>

                                    {unpaidTaxRecords.map((record) => (
                                        <option key={record.id} value={record.id}>
                                            {record.vehicle?.brand} -{" "}
                                            {record.vehicle?.license_plate} (
                                            {getTaxTypeLabel(record.tax_type)})
                                        </option>
                                    ))}
                                </select>

                                {unpaidTaxRecords.length === 0 && (
                                    <p className="error-message">
                                        Tidak ada data Pajak/KIR yang belum lunas.
                                    </p>
                                )}
                            </div>

                            <div className="form-group">
                                <label>Tanggal Pembayaran</label>
                                <input
                                    type="date"
                                    name="paid_date"
                                    value={paymentData.paid_date}
                                    onChange={handlePaymentChange}
                                    required
                                />
                            </div>

                            <div className="form-group">
                                <label>Nominal Pembayaran</label>
                                <input
                                    type="number"
                                    name="amount"
                                    value={paymentData.amount}
                                    onChange={handlePaymentChange}
                                    min="0"
                                    placeholder="Masukkan nominal"
                                    required
                                />
                            </div>

                            <div className="form-group">
                                <label>Bukti Pembayaran</label>
                                <input
                                    type="file"
                                    name="payment_proof"
                                    accept=".pdf,.jpg,.jpeg,.png"
                                    onChange={handlePaymentChange}
                                />
                            </div>

                            <div className="form-actions">
                                <button
                                    type="button"
                                    onClick={() => {
                                        setShowPaymentForm(false);
                                        setSelectedPaymentTaxId("");
                                    }}
                                >
                                    Batal
                                </button>

                                <button
                                    type="submit"
                                    disabled={unpaidTaxRecords.length === 0}
                                >
                                    Simpan Pembayaran
                                </button>
                            </div>
                        </form>
                    </div>
                </div>
            )}

            {showForm && (
                <div className="modal-overlay">
                    <div className="modal-content">
                        <h2>Tambah Pajak / KIR</h2>

                        <form onSubmit={handleSubmit}>
                            <div className="form-group">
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
                            </div>

                            <div className="form-group">
                                <label>Jenis Administrasi</label>
                                <select
                                    name="tax_type"
                                    value={formData.tax_type}
                                    onChange={handleChange}
                                    required
                                >
                                    <option value="pajak_kendaraan">Pajak Kendaraan</option>
                                    <option value="KIR">KIR</option>
                                </select>
                            </div>

                            <div className="form-group">
                                <label>Tanggal Jatuh Tempo</label>
                                <input
                                    type="date"
                                    name="due_date"
                                    value={formData.due_date}
                                    onChange={handleChange}
                                    required
                                />
                            </div>

                            <div className="form-group">
                                <label>Catatan</label>
                                <textarea
                                    name="notes"
                                    value={formData.notes}
                                    onChange={handleChange}
                                    placeholder="Tambahkan informasi jika diperlukan"
                                />
                            </div>

                            <div className="form-actions">
                                <button
                                    type="button"
                                    onClick={() => setShowForm(false)}
                                >
                                    Batal
                                </button>

                                <button type="submit">
                                    Simpan Data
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