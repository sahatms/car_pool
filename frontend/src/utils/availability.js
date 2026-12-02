import { getVehicleAvailability } from "../services/api";
import { parseDateTime } from "./bookingStatus";
import { overlaps, toDateKey } from "./schedule";

/**
 * Cek ulang ketersediaan ke backend tepat sebelum submit.
 * Mengembalikan pesan error atau null bila aman.
 */
export async function checkLatestAvailability(vehicleId, start, end) {
  const data = await getVehicleAvailability(
    vehicleId,
    toDateKey(start),
    toDateKey(end)
  );

  if (data.vehicle_status !== "active") {
    return "Kendaraan sedang tidak tersedia (inactive) dan tidak dapat dibooking.";
  }

  const conflict = data.bookings.some((booking) =>
    overlaps(
      parseDateTime(booking.start_datetime),
      parseDateTime(booking.end_datetime),
      start,
      end
    )
  );

  if (conflict) {
    return "Jadwal yang dipilih baru saja terisi. Silakan pilih waktu lain.";
  }

  if (data.days.some((day) => day.is_maintenance)) {
    return "Kendaraan dijadwalkan maintenance pada tanggal tersebut.";
  }

  return null;
}

