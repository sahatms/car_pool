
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

export async function rejectAdminBooking(id) {
  const response = await fetch(`${API_URL}/bookings/${id}/status`, {
    method: "PATCH",
    headers: {
      Accept: "application/json",
      Authorization: `Bearer ${getToken()}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
      status: "rejected",
    }),
  });

  const result = await response.json();

  if (!response.ok) {
    throw new Error(result.message || "Gagal menolak pengajuan booking.");
  }

  return result;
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

  console.log("RESPONS API VEHICLES:", result);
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