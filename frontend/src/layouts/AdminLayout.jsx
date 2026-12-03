import { useEffect, useState } from "react";
import Icon from "../components/common/Icon";

// Menu dikelompokkan agar mudah dipindai.
const MENU_GROUPS = [
    {
        label: "Ringkasan",
        items: [{ id: "dashboard", label: "Dashboard", icon: "dashboard" }],
    },
    {
        label: "Operasional",
        items: [
            { id: "bookings", label: "Manajemen Booking", icon: "clipboard" },
            { id: "usage", label: "Penggunaan & Pengembalian", icon: "key" },
        ],
    },
    {
        label: "Armada",
        items: [
            { id: "vehicles", label: "Kendaraan", icon: "car" },
            { id: "maintenance", label: "Maintenance", icon: "wrench" },
            { id: "tax", label: "Pajak & KIR", icon: "file" },
            { id: "fuel", label: "BBM", icon: "fuel", disabled: true },
        ],
    },
];

const ALL_MENUS = MENU_GROUPS.flatMap((group) => group.items);

export default function AdminLayout({ page, setPage, onLogout, children }) {
    const [sidebarOpen, setSidebarOpen] = useState(false);
    const current = ALL_MENUS.find((menu) => menu.id === page) || ALL_MENUS[0];

    // Tutup sidebar (mode HP) setiap pindah halaman & kembali ke atas.
    useEffect(() => {
        window.scrollTo({ top: 0 });
    }, [page]);

    function navigate(id) {
        setPage(id);
        setSidebarOpen(false);
    }

    return (
        <div className={`admin-layout ${sidebarOpen ? "is-sidebar-open" : ""}`}>
            <aside className="admin-sidebar" aria-label="Navigasi admin">
                <div className="admin-brand">
                    <div className="admin-brand-logo">
                        <img src="/logoPdam.png" alt="Logo PDAM" />
                    </div>
                    <div>
                        <h2>Car Pool</h2>
                        <span>Management System</span>
                    </div>
                    <button
                        type="button"
                        className="sidebar-close"
                        onClick={() => setSidebarOpen(false)}
                        aria-label="Tutup menu"
                    >
                        <Icon name="close" />
                    </button>
                </div>

                <nav className="admin-nav">
                    {MENU_GROUPS.map((group) => (
                        <div className="admin-nav-group" key={group.label}>
                            <div className="admin-menu-label">{group.label}</div>

                            {group.items.map((menu) => (
                                <button
                                    key={menu.id}
                                    type="button"
                                    className={`admin-nav-item ${page === menu.id ? "active" : ""}`}
                                    onClick={() => !menu.disabled && navigate(menu.id)}
                                    disabled={menu.disabled}
                                    aria-current={page === menu.id ? "page" : undefined}
                                    title={menu.disabled ? "Fitur belum tersedia" : menu.label}
                                >
                                    <Icon name={menu.icon} />
                                    <span className="admin-nav-text">{menu.label}</span>
                                    {menu.disabled && <small>Segera</small>}
                                </button>
                            ))}
                        </div>
                    ))}
                </nav>

                <button type="button" className="admin-logout" onClick={onLogout}>
                    <Icon name="logout" />
                    Keluar
                </button>
            </aside>

            <div
                className="admin-backdrop"
                onClick={() => setSidebarOpen(false)}
                aria-hidden="true"
            />

            <main className="admin-main">
                <header className="admin-header">
                    <div className="admin-header-left">
                        <button
                            type="button"
                            className="sidebar-toggle"
                            onClick={() => setSidebarOpen(true)}
                            aria-label="Buka menu"
                        >
                            <Icon name="menu" size={20} />
                        </button>

                        <nav className="admin-breadcrumb" aria-label="Lokasi halaman">
                            <span>Admin</span>
                            <Icon name="chevronRight" size={14} />
                            <strong>{current.label}</strong>
                        </nav>
                    </div>

                    <div className="admin-profile">
                        <div className="admin-avatar">A</div>
                        <span>Administrator</span>
                    </div>
                </header>

                <div className="admin-content">{children}</div>
            </main>
        </div>
    );
}
