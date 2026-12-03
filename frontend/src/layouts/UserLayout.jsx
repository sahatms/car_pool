import ProfileMenu from "../components/common/ProfileMenu";
import Icon from "../components/common/Icon";

export default function UserLayout({ page, setPage, children, admin, onLoginAdmin, onOpenAdmin, onLogoutAdmin }) {
  const pageTitle = page === "dashboard" ? "Dashboard" : page === "history" ? "Riwayat Booking" : "Form Peminjaman";

  return (
    <div className="app-shell">
      <aside className="sidebar">
        <div className="brand user-brand">
          <img src="/logoPdam.png" alt="Car Pool Logo" />
          <span>
            car<span className="brand-light">pool</span>
          </span>
        </div>
        <p className="nav-caption">MENU UTAMA</p>
        <button
          type="button"
          className={`nav-link ${page === "dashboard" || page === "booking" ? "active" : ""}`}
          onClick={() => setPage("dashboard")}
        >
          <Icon name="dashboard" size={18} /> Dashboard
        </button>
        <button
          type="button"
          className={`nav-link ${page === "history" ? "active" : ""}`}
          onClick={() => setPage("history")}
        >
          <Icon name="clock" size={18} /> Riwayat Booking
        </button>
        <div className="sidebar-footer">Sistem Informasi Manajemen Kendaraan</div>
      </aside>
      <main className="main-content">
        <header className="topbar">
          <div className="breadcrumb">Car Pool <span>/</span> {pageTitle}</div>
          <ProfileMenu
            admin={admin}
            onLoginAdmin={onLoginAdmin}
            onOpenAdmin={onOpenAdmin}
            onLogoutAdmin={onLogoutAdmin}
          />
        </header>
        {children}
      </main>
    </div>
  );
}
