
import { useCallback, useEffect, useMemo, useState } from "react";
import "./App.css";

import UserLayout from "./layouts/UserLayout";
import AdminLayout from "./layouts/AdminLayout";
import Login from "./pages/auth/Login";

import DashboardUser from "./pages/user/DashboardUser";
import BookingForm from "./pages/user/BookingForm";
import RiwayatBooking from "./pages/user/RiwayatBooking";

import DashboardAdmin from "./pages/admin/DashboardAdmin";
import KendaraanAdmin from "./pages/admin/KendaraanAdmin";
import ManajemenBookingAdmin from "./pages/admin/ManajemenBookingAdmin";
import PenggunaanPengembalianAdmin from "./pages/admin/PenggunaanPengembalianAdmin";
import MaintenanceAdmin from "./pages/admin/MaintenanceAdmin";
import TaxAdmin from "./pages/admin/TaxAdmin";

import { useAuth } from "./context/AuthContext";
import { getVehicles, createBooking } from "./services/api";
import {
  getVehicleStatusLabel as getVehicleStatus,
  parseDateTime,
} from "./utils/bookingStatus";
import { saveBookingReference } from "./utils/bookingHistory";
import { checkLatestAvailability } from "./utils/availability";

function viewFromPath(pathname) {
  if (pathname.startsWith("/admin/login")) return "login";
  if (pathname.startsWith("/admin")) return "admin";
  return "user";
}

const EMPTY_BOOKING = {
  full_name: "",
  employee_number: "",
  department: "",
  phone_number: "",
  destination: "",
  purpose: "",
  passenger_count: 1,
  driver_name: "",
  start_datetime: "",
  end_datetime: "",
};

export default function App() {
  const { user, loading: authLoading, logout } = useAuth();

  // Tampilan ditentukan oleh URL: "/" (user), "/admin/login", "/admin".
  const [view, setView] = useState(() => viewFromPath(window.location.pathname));

  const [page, setPage] = useState("dashboard");
  const [selectedVehicle, setSelectedVehicle] = useState(null);
  const [search, setSearch] = useState("");

  const [booking, setBooking] = useState(EMPTY_BOOKING);

  const [submitting, setSubmitting] = useState(false);
  const [errorMessage, setErrorMessage] = useState("");
  const [historyNotice, setHistoryNotice] = useState("");
  const [calendarRefreshToken, setCalendarRefreshToken] = useState(0);
  const [vehicles, setVehicles] = useState([]);
  const [loadingVehicles, setLoadingVehicles] = useState(true);
  const [vehicleError, setVehicleError] = useState("");

  // Pindah halaman dengan memperbarui URL (tanpa library router).
  const navigateTo = useCallback((path, { replace = false } = {}) => {
    if (window.location.pathname !== path) {
      window.history[replace ? "replaceState" : "pushState"]({}, "", path);
    }

    setView(viewFromPath(path));
  }, []);

  // Tombol back/forward browser.
  useEffect(() => {
    function handlePopState() {
      setView(viewFromPath(window.location.pathname));
    }

    window.addEventListener("popstate", handlePopState);
    return () => window.removeEventListener("popstate", handlePopState);
  }, []);

  // Penjaga akses berdasarkan token admin (diperiksa AuthContext ke backend).
  useEffect(() => {
    if (authLoading) return;

    // /admin tanpa login -> wajib lewat halaman login.
    if (!user && view === "admin") {
      navigateTo("/admin/login", { replace: true });
    }

    // Sudah login lalu membuka /admin/login -> langsung ke dashboard admin.
    if (user && view === "login") {
      navigateTo("/admin", { replace: true });
    }
  }, [user, authLoading, view, navigateTo]);

  // Mengambil data kendaraan
  useEffect(() => {
    async function fetchVehicleData() {
      try {
        setLoadingVehicles(true);
        setVehicleError("");

        const data = await getVehicles();
        setVehicles(data);
      } catch (error) {
        setVehicleError(
          "Tidak dapat mengambil data kendaraan. Pastikan server Laravel berjalan."
        );
      } finally {
        setLoadingVehicles(false);
      }
    }

    fetchVehicleData();
  }, []);

  const filteredVehicles = useMemo(
    () =>
      vehicles.filter((vehicle) =>
        `${vehicle.brand} ${vehicle.license_plate}`
          .toLowerCase()
          .includes(search.toLowerCase())
      ),
    [vehicles, search]
  );

  const availableCount = vehicles.filter(
    (vehicle) => vehicle.status === "active"
  ).length;

  function openBooking(vehicle) {
    if (vehicle.status !== "active") return;

    setSelectedVehicle(vehicle);
    setBooking((current) => ({
      ...current,
      start_datetime: "",
      end_datetime: "",
    }));
    setErrorMessage("");
    setPage("booking");
  }

  // Dipanggil kalender setiap kali pilihan jadwal berubah.
  const handleScheduleChange = useCallback(({ start_datetime, end_datetime }) => {
    setBooking((current) =>
      current.start_datetime === start_datetime &&
      current.end_datetime === end_datetime
        ? current
        : { ...current, start_datetime, end_datetime }
    );
  }, []);

  function validateBooking() {
    const required = {
      full_name: "Nama peminjam",
      department: "Unit / Bagian",
      phone_number: "Nomor telepon",
      destination: "Tujuan peminjaman",
      purpose: "Keperluan peminjaman",
      driver_name: "Nama pengemudi",
    };

    const missing = Object.entries(required)
      .filter(([key]) => !String(booking[key] || "").trim())
      .map(([, label]) => label);

    if (missing.length > 0) {
      return `Lengkapi data berikut: ${missing.join(", ")}.`;
    }

    if (!booking.start_datetime || !booking.end_datetime) {
      return "Pilih tanggal, jam mulai, dan jam selesai pada kalender.";
    }

    const start = parseDateTime(booking.start_datetime);
    const end = parseDateTime(booking.end_datetime);

    if (end <= start) {
      return "Waktu selesai harus lebih besar daripada waktu mulai.";
    }

    if (start < new Date()) {
      return "Waktu mulai sudah lewat. Silakan pilih jadwal lain.";
    }

    if (Number(booking.passenger_count) < 1) {
      return "Jumlah penumpang minimal 1 orang.";
    }

    return null;
  }

  async function submitBooking(event) {
    event.preventDefault();

    if (!selectedVehicle || submitting) return;

    setErrorMessage("");

    const validationError = validateBooking();

    if (validationError) {
      setErrorMessage(validationError);
      return;
    }

    setSubmitting(true);

    try {
      // Cek ulang dengan data terbaru. Backend tetap penentu akhir.
      const latestError = await checkLatestAvailability(
        selectedVehicle.id,
        parseDateTime(booking.start_datetime),
        parseDateTime(booking.end_datetime)
      );

      if (latestError) {
        setErrorMessage(latestError);
        setCalendarRefreshToken((value) => value + 1);
        return;
      }

      const result = await createBooking({
        ...booking,
        vehicle_id: selectedVehicle.id,
        passenger_count: Number(booking.passenger_count),
      });

      saveBookingReference(result.data.id, result.access_token);
      setCalendarRefreshToken((value) => value + 1);
      setHistoryNotice(
        `Pengajuan ${result.data.booking_code} berhasil dikirim dan menunggu persetujuan admin.`
      );
      setBooking(EMPTY_BOOKING);
      setPage("history");
    } catch (error) {
      setErrorMessage(error.message);
      // Jadwal mungkin baru saja terisi: muat ulang kalender.
      setCalendarRefreshToken((value) => value + 1);
    } finally {
      setSubmitting(false);
    }
  }

  function cancelBooking() {
    setErrorMessage("");
    setPage("dashboard");
  }

  // Logout admin (dari panel admin maupun menu profil) -> kembali ke Dashboard User.
  async function handleLogout() {
    try {
      await logout();
    } catch (error) {
      console.error("Logout gagal:", error);
    } finally {
      setPage("dashboard");
      navigateTo("/");
    }
  }

  function openAdmin() {
    setPage("dashboard");
    navigateTo("/admin");
  }

  // Menunggu pemeriksaan token Admin
  if (authLoading) {
    return (
      <div className="login-page">
        <p>Memeriksa sesi login...</p>
      </div>
    );
  }

  // Halaman Login Admin
  if (view === "login" && !user) {
    return (
      <Login
        onLoginSuccess={openAdmin}
        onBack={() => {
          setPage("dashboard");
          navigateTo("/");
        }}
      />
    );
  }

  // Halaman Admin
  if (view === "admin" && user) {
    return (
      <AdminLayout
        page={page}
        setPage={setPage}
        onLogout={handleLogout}
      >
        {page === "dashboard" && <DashboardAdmin onNavigate={setPage} />}

        {page === "vehicles" && <KendaraanAdmin />}

        {page === "bookings" && <ManajemenBookingAdmin />}

        {page === "usage" && <PenggunaanPengembalianAdmin />}

        {page === "maintenance" && <MaintenanceAdmin />}

        {page === "tax" && <TaxAdmin />}
      </AdminLayout>
    );
  }

  // Halaman User
  return (
    <UserLayout
      page={page}
      setPage={setPage}
      admin={user}
      onLoginAdmin={() => navigateTo("/admin/login")}
      onOpenAdmin={openAdmin}
      onLogoutAdmin={handleLogout}
    >
      {page === "dashboard" && (
        <DashboardUser
          filteredVehicles={filteredVehicles}
          loadingVehicles={loadingVehicles}
          vehicleError={vehicleError}
          availableCount={availableCount}
          search={search}
          setSearch={setSearch}
          openBooking={openBooking}
          getVehicleStatus={getVehicleStatus}
        />
      )}

      {page === "booking" && selectedVehicle && (
        <BookingForm
          selectedVehicle={selectedVehicle}
          booking={booking}
          setBooking={setBooking}
          submitBooking={submitBooking}
          submitting={submitting}
          errorMessage={errorMessage}
          cancelBooking={cancelBooking}
          onScheduleChange={handleScheduleChange}
          calendarRefreshToken={calendarRefreshToken}
        />
      )}

      {page === "history" && (
        <RiwayatBooking
          notice={historyNotice}
          onDismissNotice={() => setHistoryNotice("")}
        />
      )}
    </UserLayout>
  );
}
