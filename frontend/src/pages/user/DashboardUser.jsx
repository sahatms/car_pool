import Icon from "../../components/common/Icon";
import { API_URL } from "../../services/api";

const STORAGE_URL = API_URL.replace(/\/api$/, "/storage");

const WHEEL_LABELS = {
  "2_wheels": "Roda 2",
  "4_wheels": "Roda 4",
  "6_wheels": "Roda 6",
};

// Ilustrasi kendaraan seragam bila kendaraan belum memiliki foto.
function VehicleIllustration() {
  return (
    <svg className="vehicle-illustration" viewBox="0 0 120 64" aria-hidden="true">
      <ellipse cx="60" cy="56" rx="46" ry="4" fill="currentColor" opacity=".12" />
      <path
        d="M14 44V34l9-14a6 6 0 0 1 5-3h46a6 6 0 0 1 4.6 2.2L90 32l13 3a5 5 0 0 1 4 4.9V44a3 3 0 0 1-3 3H17a3 3 0 0 1-3-3z"
        fill="currentColor"
      />
      <path d="M27 22h19v10H21zM51 22h22l8 10H51z" fill="#fff" opacity=".85" />
      <circle cx="34" cy="47" r="7.5" fill="#1e3a5f" />
      <circle cx="34" cy="47" r="3" fill="#fff" />
      <circle cx="88" cy="47" r="7.5" fill="#1e3a5f" />
      <circle cx="88" cy="47" r="3" fill="#fff" />
    </svg>
  );
}

export default function DashboardUser({
  filteredVehicles, loadingVehicles, vehicleError, availableCount,
  search, setSearch, openBooking, getVehicleStatus,
}) {
  const keyword = search.trim();

  return (
    <section className="page-content user-dashboard">
      <div className="section-heading">
        <div>
          <h2>Kendaraan Tersedia</h2>
          <p>Pilih kendaraan untuk melihat jadwal kosong dan mengajukan peminjaman.</p>
        </div>
        <div className="available-count">
          <strong>{loadingVehicles ? "–" : availableCount}</strong>
          <span>Kendaraan<br />tersedia</span>
        </div>
      </div>

      <div className="toolbar">
        <label className="search-box">
          <Icon name="search" size={18} />
          <input
            aria-label="Cari kendaraan"
            type="search"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Cari merek atau nomor polisi"
          />
        </label>

        {keyword && !loadingVehicles && (
          <span className="availability-label">
            {filteredVehicles.length} hasil untuk “{keyword}”
          </span>
        )}
      </div>

      <div className="vehicle-grid">
        {loadingVehicles ? (
          <div className="empty-state">Memuat data kendaraan...</div>
        ) : vehicleError ? (
          <div className="empty-state">{vehicleError}</div>
        ) : filteredVehicles.length === 0 ? (
          <div className="empty-state">
            {keyword ? "Kendaraan tidak ditemukan." : "Belum ada data kendaraan."}
          </div>
        ) : (
          filteredVehicles.map((vehicle) => {
            const isSelectable = vehicle.status === "active";

            const photoUrl = vehicle.photo
              ? vehicle.photo.startsWith("http")
                ? vehicle.photo
                : `${STORAGE_URL}/${vehicle.photo}`
              : null;

            return (
              <article
                className={`vehicle-card ${!isSelectable ? "disabled" : ""}`}
                key={vehicle.id}
                onClick={() => {
                  if (isSelectable) openBooking(vehicle);
                }}
                role={isSelectable ? "button" : undefined}
                tabIndex={isSelectable ? 0 : -1}
                aria-disabled={!isSelectable}
                onKeyDown={(e) => {
                  if (isSelectable && (e.key === "Enter" || e.key === " ")) {
                    e.preventDefault();
                    openBooking(vehicle);
                  }
                }}
              >
                <div className="vehicle-image">
                  {photoUrl ? (
                    <img src={photoUrl} alt={vehicle.brand} />
                  ) : (
                    <div className="vehicle-placeholder">
                      <VehicleIllustration />
                    </div>
                  )}

                  <span className={`status-pill status-${vehicle.status}`}>
                    <i></i>
                    {getVehicleStatus(vehicle.status)}
                  </span>
                </div>

                <div className="vehicle-info">
                  <h3>{vehicle.brand}</h3>
                  <p className="plate">{vehicle.license_plate}</p>

                  <div className="vehicle-specs">
                    {vehicle.vehicle_category && <span>{vehicle.vehicle_category}</span>}
                    <span>{WHEEL_LABELS[vehicle.vehicle_type] || vehicle.vehicle_type}</span>
                  </div>

                  <button
                    type="button"
                    className="outline-button"
                    disabled={!isSelectable}
                    onClick={(e) => {
                      e.stopPropagation();
                      if (isSelectable) openBooking(vehicle);
                    }}
                  >
                    {isSelectable ? "Lihat Jadwal & Booking" : "Tidak Dapat Dibooking"}
                  </button>
                </div>
              </article>
            );
          })
        )}
      </div>
    </section>
  );
}
