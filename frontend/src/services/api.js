
export const API_URL = "http://127.0.0.1:8000/api";

const TOKEN_KEY = "car_pool_admin_token";

// Mengambil token Admin
export function getToken() {
  return localStorage.getItem(TOKEN_KEY);
}

// Menyimpan token Admin
export function saveToken(token) {
  localStorage.setItem(TOKEN_KEY, token);
}

// Menghapus token Admin
export function removeToken() {
  localStorage.removeItem(TOKEN_KEY);
}

// Header untuk API yang membutuhkan autentikasi
function getAuthHeaders() {
  return {
    Accept: "application/json",
    Authorization: `Bearer ${getToken()}`,
  };
}

// Login Admin
export async function loginAdmin(payload) {
  const response = await fetch(`${API_URL}/login`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Accept: "application/json",
    },
    body: JSON.stringify(payload),
  });

  const result = await response.json();

  if (!response.ok) {
    const errors = result.errors
      ? Object.values(result.errors).flat().join("\n")
      : result.message;

    throw new Error(errors || "Login gagal.");
  }

  saveToken(result.token);
  return result;
}

// Mengambil data Admin yang sedang login
export async function getCurrentUser() {
  const response = await fetch(`${API_URL}/user`, {
    headers: getAuthHeaders(),
  });

  if (!response.ok) {
    throw new Error("Sesi login tidak valid.");
  }

  return await response.json();
}

// Logout Admin
export async function logoutAdmin() {
  const response = await fetch(`${API_URL}/logout`, {
    method: "POST",
    headers: getAuthHeaders(),
  });

  if (!response.ok) {
    throw new Error("Gagal logout.");
  }

  removeToken();
  return await response.json();
}

// Mengambil daftar kendaraan
export async function getVehicles() {
  const response = await fetch(`${API_URL}/vehicles`, {
    headers: { Accept: "application/json" },
  });

  if (!response.ok) {
    throw new Error("Gagal mengambil data kendaraan.");
  }

  const result = await response.json();
  return result.data || [];
}

// Membuat booking
export async function createBooking(payload) {
  const response = await fetch(`${API_URL}/bookings`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Accept: "application/json",
    },
    body: JSON.stringify(payload),
  });

  const result = await response.json();

  if (!response.ok) {
    const validationErrors = result.errors
      ? Object.values(result.errors).flat().join("\n")
      : result.message;

    throw new Error(validationErrors || "Pengajuan booking gagal.");
  }

  return result;
}


// Mengambil daftar booking untuk Admin
export async function getAdminBookings() {
  const response = await fetch(`${API_URL}/bookings`, {
    headers: {
      Accept: "application/json",
      Authorization: `Bearer ${getToken()}`,
    },
  });

  const result = await response.json();

  if (!response.ok) {
    throw new Error(result.message || "Gagal mengambil data booking.");
  }

  return result.data || [];
}

// Menggabungkan pesan error validasi Laravel (422) menjadi satu teks.
function extractError(result, fallback) {
  if (result?.errors) {
    return Object.values(result.errors).flat().join("\n");
  }

  return result?.message || fallback;
}

async function readJson(response) {
  try {
    return await response.json();
  } catch {
    return {};
  }
}

// PUBLIK: kalender ketersediaan kendaraan (tanpa data pribadi).
// startDate & endDate berformat YYYY-MM-DD.
export async function getVehicleAvailability(vehicleId, startDate, endDate) {
  const params = new URLSearchParams({
    start_date: startDate,
    end_date: endDate,
  });

  const response = await fetch(
    `${API_URL}/vehicles/${vehicleId}/availability?${params}`,
    { headers: { Accept: "application/json" } }
  );

  const result = await readJson(response);

  if (!response.ok) {
    throw new Error(
      extractError(result, "Gagal mengambil jadwal ketersediaan kendaraan.")
    );
  }

  return result;
}

// PUBLIK: status satu booking untuk Riwayat (butuh token booking).
export async function trackBooking(id, token) {
  const response = await fetch(`${API_URL}/bookings/${id}/track/${token}`, {
    headers: { Accept: "application/json" },
  });

  const result = await readJson(response);

  if (!response.ok) {
    const error = new Error(
      extractError(result, "Gagal mengambil status booking.")
    );
    error.status = response.status;
    throw error;
  }

  return result.data;
}

// ADMIN: detail booking
export async function getAdminBookingDetail(id) {
  const response = await fetch(`${API_URL}/bookings/${id}`, {
    headers: getAuthHeaders(),
  });

  const result = await readJson(response);

  if (!response.ok) {
    throw new Error(extractError(result, "Gagal mengambil detail booking."));
  }

  return result.data;
}

// ADMIN: menyetujui booking pending
export async function approveAdminBooking(id, payload) {
  const response = await fetch(`${API_URL}/bookings/${id}/approve`, {
    method: "PATCH",
    headers: {
      ...getAuthHeaders(),
      "Content-Type": "application/json",
    },
    body: JSON.stringify(payload),
  });

  const result = await readJson(response);

  if (!response.ok) {
    throw new Error(extractError(result, "Gagal menyetujui booking."));
  }

  return result;
}

// ADMIN: membatalkan booking pending / approved
export async function cancelAdminBooking(id, payload = {}) {
  const response = await fetch(`${API_URL}/bookings/${id}/cancel`, {
    method: "PATCH",
    headers: {
      ...getAuthHeaders(),
      "Content-Type": "application/json",
    },
    body: JSON.stringify(payload),
  });

  const result = await readJson(response);

  if (!response.ok) {
    throw new Error(extractError(result, "Gagal membatalkan booking."));
  }

  return result;
}

// ADMIN: unduh laporan rekap booking (PDF)
// params: { start_date, end_date, vehicle_id?, status? }
export async function downloadBookingReport(params) {
  const query = new URLSearchParams(
    Object.fromEntries(
      Object.entries(params).filter(([, value]) => value !== "" && value != null)
    )
  );

  const response = await fetch(`${API_URL}/reports/bookings/pdf?${query}`, {
    headers: {
      Authorization: `Bearer ${getToken()}`,
      Accept: "application/pdf, application/json",
    },
  });

  if (!response.ok) {
    const result = await readJson(response);
    throw new Error(extractError(result, "Gagal mengunduh laporan."));
  }

  const blob = await response.blob();
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");

  link.href = url;
  link.download = `Laporan-Booking-${params.start_date}_${params.end_date}.pdf`;
  document.body.appendChild(link);
  link.click();
  link.remove();
  URL.revokeObjectURL(url);
}

// Mengambil catatan pajak untuk Admin
export async function getAdminTaxRecords() {
  const response = await fetch(`${API_URL}/vehicle-tax-records`, {
    headers: {
      Accept: "application/json",
      Authorization: `Bearer ${getToken()}`,
    },
  });

  const result = await response.json();

  if (!response.ok) {
    throw new Error(result.message || "Gagal mengambil data pajak.");
  }

  // Laravel paginate mengembalikan daftar pada properti data
  return result.data || [];
}

export async function createAdminTaxRecord(payload) {
  const response = await fetch(`${API_URL}/vehicle-tax-records`, {
    method: "POST",
    headers: {
      Accept: "application/json",
      Authorization: `Bearer ${getToken()}`,
    },
    body: payload,
  });

  const result = await response.json();

  if (!response.ok) {
    throw new Error(result.message || "Gagal menambahkan data pajak.");
  }

  return result;
}

export async function updateAdminTaxRecord(id, payload) {
  payload.append("_method", "PUT");

  const response = await fetch(`${API_URL}/vehicle-tax-records/${id}`, {
    method: "POST",
    headers: {
      Accept: "application/json",
      Authorization: `Bearer ${getToken()}`,
    },
    body: payload,
  });

  const result = await response.json();

  if (!response.ok) {
    throw new Error(result.message || "Gagal memperbarui data pajak.");
  }

  return result;
}

export async function deleteAdminTaxRecord(id) {
  const response = await fetch(`${API_URL}/vehicle-tax-records/${id}`, {
    method: "DELETE",
    headers: {
      Accept: "application/json",
      Authorization: `Bearer ${getToken()}`,
    },
  });

  const result = await response.json();

  if (!response.ok) {
    throw new Error(result.message || "Gagal menghapus data pajak.");
  }

  return result;
}

// ADMIN: Mengambil daftar kendaraan
export const getAdminVehicles = async () => {
  const response = await fetch(`${API_URL}/vehicles`, {
    headers: {
      Authorization: `Bearer ${getToken()}`,
      Accept: "application/json",
    },
  });

  const result = await response.json();

  if (!response.ok) {
    throw new Error(result.message || "Gagal mengambil data kendaraan.");
  }

  return result.data || [];
};

// ADMIN: Menambahkan kendaraan
export const createVehicle = async (payload) => {
  const response = await fetch(`${API_URL}/vehicles`, {
    method: "POST",
    headers: {
      Authorization: `Bearer ${getToken()}`,
      Accept: "application/json",
      "Content-Type": "application/json",
    },
    body: JSON.stringify(payload),
  });

  const result = await response.json();

  if (!response.ok) {
    throw new Error(result.message || "Gagal menambahkan kendaraan.");
  }

  return result;
};

// ADMIN: Mengubah kendaraan
export const updateVehicle = async (id, payload) => {
  const response = await fetch(`${API_URL}/vehicles/${id}`, {
    method: "PUT",
    headers: {
      Authorization: `Bearer ${getToken()}`,
      Accept: "application/json",
      "Content-Type": "application/json",
    },
    body: JSON.stringify(payload),
  });

  const result = await response.json();

  if (!response.ok) {
    throw new Error(result.message || "Gagal mengubah kendaraan.");
  }

  return result;
};

// ADMIN: Menghapus kendaraan
export const deleteVehicle = async (id) => {
  const response = await fetch(`${API_URL}/vehicles/${id}`, {
    method: "DELETE",
    headers: {
      Authorization: `Bearer ${getToken()}`,
      Accept: "application/json",
    },
  });

  const result = await response.json();

  if (!response.ok) {
    throw new Error(result.message || "Gagal menghapus kendaraan.");
  }

  return result;
};

// ADMIN: Mencatat penggunaan kendaraan
export async function createVehicleUsage(bookingId, payload) {
  const response = await fetch(`${API_URL}/bookings/${bookingId}/usage`, {
    method: "POST",
    headers: {
      ...getAuthHeaders(),
      "Content-Type": "application/json",
    },
    body: JSON.stringify(payload),
  });

  const result = await response.json();

  if (!response.ok) {
    const errors = result.errors
      ? Object.values(result.errors).flat().join("\n")
      : result.message;

    throw new Error(errors || "Gagal mencatat penggunaan kendaraan.");
  }

  return result;
}

// ADMIN: Mencatat pengembalian kendaraan
export async function createVehicleReturn(usageId, payload) {
  const response = await fetch(`${API_URL}/vehicle-usages/${usageId}/return`, {
    method: "POST",
    headers: {
      ...getAuthHeaders(),
      "Content-Type": "application/json",
    },
    body: JSON.stringify(payload),
  });

  const result = await response.json();

  if (!response.ok) {
    const errors = result.errors
      ? Object.values(result.errors).flat().join("\n")
      : result.message;

    throw new Error(errors || "Gagal mencatat pengembalian kendaraan.");
  }

  return result;
}

export const getAdminMaintenances = async () => {
  const response = await fetch(`${API_URL}/vehicle-maintenances`, {
    method: "GET",
    headers: {
      Authorization: `Bearer ${getToken()}`,
      Accept: "application/json",
    },
  });

  const result = await response.json();

  if (!response.ok) {
    throw new Error(result.message || "Gagal mengambil data maintenance.");
  }

  return result;
};

export const deleteAdminMaintenance = async (id) => {
  const response = await fetch(
    `${API_URL}/vehicle-maintenances/${id}`,
    {
      method: "DELETE",
      headers: {
        Authorization: `Bearer ${getToken()}`,
        Accept: "application/json",
      },
    }
  );

  const result = await response.json();

  if (!response.ok) {
    throw new Error(result.message || "Gagal menghapus maintenance.");
  }

  return result;
};