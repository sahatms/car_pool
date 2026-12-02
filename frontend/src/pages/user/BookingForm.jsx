import AvailabilityCalendar from "../../components/booking/AvailabilityCalendar";
import { formatDateTime } from "../../utils/bookingStatus";

export default function BookingForm({
  selectedVehicle, booking, setBooking, submitBooking, submitting, errorMessage, cancelBooking,
  onScheduleChange, calendarRefreshToken,
}) {
  const scheduleSelected = booking.start_datetime && booking.end_datetime;

  return (
        <section className="page-content narrow-content">
            <span className="eyebrow">PENGAJUAN PEMINJAMAN</span>

            <h1 className="page-title">Formulir peminjaman</h1>

            <p className="page-description">
              Lengkapi data berikut untuk kendaraan{" "}
              <strong>{selectedVehicle.brand}</strong> ({selectedVehicle.license_plate}).
            </p>

            <div className="booking-form schedule-step">
              <div className="step-heading">
                <span className="step-number">1</span>
                <div>
                  <h3>Pilih jadwal peminjaman</h3>
                  <p>Pilih tanggal pada kalender, lalu tentukan jam mulai dan selesai.</p>
                </div>
              </div>

              <AvailabilityCalendar
                key={selectedVehicle.id}
                vehicle={selectedVehicle}
                refreshToken={calendarRefreshToken}
                onChange={onScheduleChange}
              />
            </div>

            <form className="booking-form" onSubmit={submitBooking}>
              <div className="step-heading">
                <span className="step-number">2</span>
                <div>
                  <h3>Data pemohon & perjalanan</h3>
                  <p>Data ini juga dipakai untuk mengisi formulir Model C.</p>
                </div>
              </div>

              <div className={`schedule-summary ${scheduleSelected ? "" : "is-empty"}`}>
                {scheduleSelected ? (
                  <>
                    <span>Jadwal dipilih</span>
                    <strong>
                      {formatDateTime(booking.start_datetime)} – {formatDateTime(booking.end_datetime)}
                    </strong>
                  </>
                ) : (
                  <span>Belum ada jadwal dipilih. Pilih tanggal dan jam pada langkah 1.</span>
                )}
              </div>

              <div className="form-grid">

                {/* Identitas Peminjam */}
                <label>
                  Nama peminjam
                  <input
                    required
                    value={booking.full_name}
                    onChange={(e) =>
                      setBooking({ ...booking, full_name: e.target.value })
                    }
                    placeholder="Masukkan nama lengkap"
                  />
                </label>

                <label>
                  Nomor pegawai (NIP)
                  <input
                    value={booking.employee_number}
                    onChange={(e) =>
                      setBooking({ ...booking, employee_number: e.target.value })
                    }
                    placeholder="Masukkan nomor pegawai"
                  />
                </label>

                <label>
                  Unit / Bagian
                  <input
                    required
                    value={booking.department}
                    onChange={(e) =>
                      setBooking({ ...booking, department: e.target.value })
                    }
                    placeholder="Masukkan unit atau bagian"
                  />
                </label>

                <label>
                  Nomor telepon
                  <input
                    required
                    type="tel"
                    value={booking.phone_number}
                    onChange={(e) =>
                      setBooking({ ...booking, phone_number: e.target.value })
                    }
                    placeholder="Masukkan nomor telepon"
                  />
                </label>

                {/* Detail Peminjaman */}
                <label className="full-width">
                  Tujuan peminjaman
                  <input
                    required
                    value={booking.destination}
                    onChange={(e) =>
                      setBooking({ ...booking, destination: e.target.value })
                    }
                    placeholder="Masukkan lokasi atau tujuan perjalanan"
                  />
                </label>

                <label className="full-width">
                  Keperluan peminjaman
                  <textarea
                    required
                    value={booking.purpose}
                    onChange={(e) =>
                      setBooking({ ...booking, purpose: e.target.value })
                    }
                    placeholder="Jelaskan keperluan peminjaman"
                  />
                </label>

                <label>
                  Jumlah penumpang
                  <input
                    required
                    type="number"
                    min="1"
                    max="100"
                    value={booking.passenger_count}
                    onChange={(e) =>
                      setBooking({ ...booking, passenger_count: e.target.value })
                    }
                  />
                </label>

                <label>
                  Nama pengemudi
                  <input
                    required
                    value={booking.driver_name}
                    onChange={(e) =>
                      setBooking({ ...booking, driver_name: e.target.value })
                    }
                    placeholder="Masukkan nama pengemudi"
                  />
                </label>

              </div>

              {errorMessage && (
                <div className="form-error">
                  {errorMessage}
                </div>
              )}

              <div className="form-actions">
                <button
                  type="button"
                  className="outline-button"
                  onClick={cancelBooking}
                  disabled={submitting}
                >
                  Batal
                </button>

                <button
                  className="primary-button"
                  type="submit"
                  disabled={submitting || !scheduleSelected}
                >
                  {submitting ? "Mengirim Pengajuan..." : "Ajukan Peminjaman →"}
                </button>
              </div>

              <p className="form-hint">
                Setelah pengajuan terkirim, status booking menjadi <strong>Menunggu
                Persetujuan</strong> dan jadwal langsung dikunci. Unduh formulir Model C
                di halaman Riwayat Booking, cetak, tandatangani, lalu serahkan ke admin.
                Booking disetujui setelah admin menerima dokumen tersebut.
              </p>
            </form>
    </section>
  );
}
