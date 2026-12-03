import { useEffect, useId, useRef, useState } from "react";

/**
 * Profil pengguna di kanan atas Dashboard User.
 * Tampilan profil (avatar U, "Pengguna", "Akses umum") dipertahankan;
 * seluruh area menjadi tombol yang membuka dropdown.
 *
 * - Belum login admin  : Login Admin
 * - Sudah login admin  : Dashboard Admin, Logout
 */
export default function ProfileMenu({ admin, onLoginAdmin, onOpenAdmin, onLogoutAdmin }) {
    const [open, setOpen] = useState(false);
    const [loggingOut, setLoggingOut] = useState(false);
    const wrapperRef = useRef(null);
    const menuId = useId();

    // Tutup saat klik/tap di luar menu atau menekan Escape.
    useEffect(() => {
        if (!open) return undefined;

        function handlePointer(event) {
            if (wrapperRef.current && !wrapperRef.current.contains(event.target)) {
                setOpen(false);
            }
        }

        function handleKey(event) {
            if (event.key === "Escape") setOpen(false);
        }

        document.addEventListener("pointerdown", handlePointer);
        document.addEventListener("keydown", handleKey);

        return () => {
            document.removeEventListener("pointerdown", handlePointer);
            document.removeEventListener("keydown", handleKey);
        };
    }, [open]);

    function choose(action) {
        setOpen(false);
        action();
    }

    async function handleLogout() {
        try {
            setLoggingOut(true);
            await onLogoutAdmin();
        } finally {
            setLoggingOut(false);
            setOpen(false);
        }
    }

    return (
        <div className="profile-menu" ref={wrapperRef}>
            <button
                type="button"
                className={`profile profile-trigger ${open ? "is-open" : ""}`}
                onClick={() => setOpen((value) => !value)}
                aria-haspopup="menu"
                aria-expanded={open}
                aria-controls={menuId}
            >
                <div className="avatar">
                    U
                    {admin && <span className="profile-admin-dot" title="Admin sedang login" />}
                </div>
                <div>
                    <strong>Pengguna</strong>
                    <small>Akses umum</small>
                </div>
                <svg
                    className="profile-chevron"
                    width="14"
                    height="14"
                    viewBox="0 0 24 24"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="2"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    aria-hidden="true"
                >
                    <path d="M6 9l6 6 6-6" />
                </svg>
            </button>

            {open && (
                <div className="profile-dropdown" id={menuId} role="menu">
                    {admin ? (
                        <>
                            <div className="profile-dropdown-head">
                                <span>Masuk sebagai admin</span>
                                <strong>{admin.name || "Administrator"}</strong>
                                {admin.email && <small>{admin.email}</small>}
                            </div>

                            <button
                                type="button"
                                role="menuitem"
                                className="profile-dropdown-item"
                                onClick={() => choose(onOpenAdmin)}
                            >
                                <MenuIcon path="M4 4h7v9H4zM13 4h7v5h-7zM13 11h7v9h-7zM4 15h7v5H4z" />
                                Dashboard Admin
                            </button>

                            <button
                                type="button"
                                role="menuitem"
                                className="profile-dropdown-item is-danger"
                                onClick={handleLogout}
                                disabled={loggingOut}
                            >
                                <MenuIcon path="M15 4h3a2 2 0 0 1 2 2v12a2 2 0 0 1-2 2h-3M10 17l-5-5 5-5M5 12h11" />
                                {loggingOut ? "Keluar..." : "Logout"}
                            </button>
                        </>
                    ) : (
                        <>
                            <div className="profile-dropdown-head">
                                <span>Akses pengelola</span>
                                <small>Khusus admin Car Pool</small>
                            </div>

                            <button
                                type="button"
                                role="menuitem"
                                className="profile-dropdown-item"
                                onClick={() => choose(onLoginAdmin)}
                            >
                                <MenuIcon path="M15 4h3a2 2 0 0 1 2 2v12a2 2 0 0 1-2 2h-3M10 17l5-5-5-5M15 12H4" />
                                Login Admin
                            </button>
                        </>
                    )}
                </div>
            )}
        </div>
    );
}

function MenuIcon({ path }) {
    return (
        <svg
            width="16"
            height="16"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="1.8"
            strokeLinecap="round"
            strokeLinejoin="round"
            aria-hidden="true"
        >
            <path d={path} />
        </svg>
    );
}
