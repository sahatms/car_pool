
export default function AdminLayout({ page, setPage, onLogout, children }) {
    const menus = [
        { id: "dashboard", label: "Dashboard", icon: "▦" },
        { id: "vehicles", label: "Kendaraan", icon: "🚘" },
        { id: "bookings", label: "Manajemen Booking", icon: "📋" },
        { id: "usage", label: "Penggunaan & Pengembalian", icon: "🚘" },
        { id: "maintenance", label: "Maintenance", icon: "🔧" },
        { id: "tax", label: "Pajak", icon: "📄" },
        { id: "fuel", label: "BBM", icon: "⛽", disabled: true },
    ];


    return (
        <div className="admin-layout">
            <aside className="admin-sidebar">
                <div className="admin-brand">
                    <div className="admin-brand-logo">
                        <img src="/logoPdam.png" alt="Logo PDAM" />
                    </div>
                    <div>
                        <h2>Car Pool</h2>
                        <span>Management System</span>
                    </div>
                </div>

                <div className="admin-menu-label">MENU UTAMA</div>

                <nav className="admin-nav">
                    {menus.map((menu) => (
                        <button
                            key={menu.id}
                            className={`admin-nav-item ${page === menu.id ? "active" : ""}`}
                            onClick={() => !menu.disabled && setPage(menu.id)}
                            disabled={menu.disabled}
                            title={menu.disabled ? "Fitur belum tersedia" : menu.label}
                        >
                            <span>{menu.icon}</span>
                            {menu.label}
                            {menu.disabled && <small>Segera</small>}
                        </button>
                    ))}
                </nav>

                <button className="admin-logout" onClick={onLogout}>
                    <span>↪</span>
                    Keluar
                </button>
            </aside>

            <main className="admin-main">
                <header className="admin-header">
                    <div>
                        <span className="admin-header-label">ADMIN PANEL</span>
                        <h2>
                            {menus.find((menu) => menu.id === page)?.label || "Dashboard"}
                        </h2>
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
