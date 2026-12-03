import { useState } from "react";
import { useAuth } from "../../context/AuthContext";
import Icon from "../../components/common/Icon";

// Identitas perusahaan (ubah di sini bila perlu).
const COMPANY_NAME = "Perumda Air Minum Tirta Hita Buleleng";

// Pesan error yang mudah dipahami.
function friendlyLoginError(err) {
    if (err instanceof TypeError) {
        return "Tidak dapat terhubung ke server. Periksa koneksi atau pastikan server backend berjalan.";
    }

    const message = err?.message || "";

    if (/too many attempts/i.test(message)) {
        return "Terlalu banyak percobaan login. Tunggu sebentar lalu coba lagi.";
    }

    return message || "Login gagal. Periksa email dan password.";
}

export default function Login({ onLoginSuccess, onBack }) {
    const { login } = useAuth();

    const [email, setEmail] = useState("");
    const [password, setPassword] = useState("");
    const [showPassword, setShowPassword] = useState(false);
    const [capsLock, setCapsLock] = useState(false);
    const [error, setError] = useState("");
    const [loading, setLoading] = useState(false);

    async function handleSubmit(event) {
        event.preventDefault();
        if (loading) return;

        setError("");
        setLoading(true);

        try {
            await login(email.trim(), password);
            onLoginSuccess();
        } catch (err) {
            setError(friendlyLoginError(err));
        } finally {
            setLoading(false);
        }
    }

    function detectCapsLock(event) {
        if (typeof event.getModifierState === "function") {
            setCapsLock(event.getModifierState("CapsLock"));
        }
    }

    const year = new Date().getFullYear();

    return (
        <div className="auth-page">
            <div className="auth-shell">
                {/* Identitas aplikasi */}
                <aside className="auth-brand">
                    <div className="auth-brand-top">
                        <div className="auth-logo">
                            <img src="/logoPdam.png" alt={`Logo ${COMPANY_NAME}`} />
                        </div>
                        <div className="auth-app-name">
                            car<span>pool</span>
                        </div>
                    </div>

                    <div className="auth-brand-body">
                        <h2>Sistem Informasi Manajemen Kendaraan</h2>
                        <p>
                            Pengelolaan booking, penggunaan, maintenance, serta pajak dan KIR
                            kendaraan operasional dalam satu sistem.
                        </p>
                    </div>

                    <div className="auth-brand-foot">
                        <Icon name="shield" size={16} />
                        Akses terbatas untuk administrator
                    </div>
                </aside>

                {/* Form login */}
                <main className="auth-panel">
                    <div className="auth-card">
                        <div className="auth-mobile-brand">
                            <img src="/logoPdam.png" alt="" />
                            <div>
                                <strong>
                                    car<span>pool</span>
                                </strong>
                                <small>Sistem Informasi Manajemen Kendaraan</small>
                            </div>
                        </div>

                        <h1>Login Administrator</h1>
                        <p className="auth-subtitle">Silakan masuk untuk mengakses halaman administrasi.</p>

                        {error && (
                            <div className="auth-alert" role="alert">
                                <Icon name="alert" size={18} />
                                <span>{error}</span>
                            </div>
                        )}

                        <form onSubmit={handleSubmit} noValidate={false}>
                            <div className="auth-field">
                                <label htmlFor="email">Email</label>
                                <div className="auth-input">
                                    <Icon name="mail" size={18} />
                                    <input
                                        id="email"
                                        type="email"
                                        inputMode="email"
                                        autoComplete="username"
                                        placeholder="nama@perusahaan.co.id"
                                        value={email}
                                        onChange={(e) => setEmail(e.target.value)}
                                        disabled={loading}
                                        required
                                        autoFocus
                                    />
                                </div>
                            </div>

                            <div className="auth-field">
                                <label htmlFor="password">Password</label>
                                <div className="auth-input">
                                    <Icon name="lock" size={18} />
                                    <input
                                        id="password"
                                        type={showPassword ? "text" : "password"}
                                        autoComplete="current-password"
                                        placeholder="Masukkan password"
                                        value={password}
                                        onChange={(e) => setPassword(e.target.value)}
                                        onKeyUp={detectCapsLock}
                                        onKeyDown={detectCapsLock}
                                        disabled={loading}
                                        required
                                    />
                                    <button
                                        type="button"
                                        className="auth-eye"
                                        onClick={() => setShowPassword((value) => !value)}
                                        aria-label={showPassword ? "Sembunyikan password" : "Tampilkan password"}
                                        aria-pressed={showPassword}
                                        title={showPassword ? "Sembunyikan password" : "Tampilkan password"}
                                    >
                                        <Icon name={showPassword ? "eyeOff" : "eye"} size={18} />
                                    </button>
                                </div>
                                {capsLock && <small className="auth-hint">Caps Lock sedang aktif.</small>}
                            </div>

                            <button type="submit" className="auth-submit" disabled={loading}>
                                {loading ? (
                                    <>
                                        <span className="auth-spinner" aria-hidden="true" />
                                        Memproses...
                                    </>
                                ) : (
                                    "Login"
                                )}
                            </button>
                        </form>

                        {onBack && (
                            <button type="button" className="auth-back" onClick={onBack}>
                                <Icon name="arrowLeft" size={16} />
                                Kembali ke Dashboard User
                            </button>
                        )}
                    </div>

                    <footer className="auth-footer">
                        © {year} {COMPANY_NAME} · Car Pool
                    </footer>
                </main>
            </div>
        </div>
    );
}
