import { useCallback, useEffect, useMemo, useState } from "react";
import { getVehicleAvailability } from "../../services/api";
import { CALENDAR_STATUS_LABELS, parseDateTime } from "../../utils/bookingStatus";
import {
  combine,
  fromDateKey,
  monthRange,
  overlaps,
  timeOptions,
  toDateKey,
  toLocalInputValue,
} from "../../utils/schedule";

const WEEKDAYS = ["Sen", "Sel", "Rab", "Kam", "Jum", "Sab", "Min"];
const MAX_EXTRA_DAYS = 6; // booking lebih dari satu hari: maksimal 7 hari.

function formatLongDate(dateKey) {
  return fromDateKey(dateKey).toLocaleDateString("id-ID", {
    weekday: "long",
    day: "numeric",
    month: "long",
    year: "numeric",
  });
}

function formatShortDate(dateKey) {
  return fromDateKey(dateKey).toLocaleDateString("id-ID", {
    weekday: "short",
    day: "numeric",
    month: "short",
  });
}

export default function AvailabilityCalendar({ vehicle, refreshToken, onChange }) {
  const today = new Date();
  const todayKey = toDateKey(today);

  const [view, setView] = useState({
    year: today.getFullYear(),
    month: today.getMonth(),
  });
  const [availability, setAvailability] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const [startDate, setStartDate] = useState("");
  const [startTime, setStartTime] = useState("");
  const [endDate, setEndDate] = useState("");
  const [endTime, setEndTime] = useState("");
  const [multiDay, setMultiDay] = useState(false);

  // Ambil jadwal bulan tampil (+ beberapa hari bulan berikutnya untuk
  // booking lebih dari satu hari).
  const loadAvailability = useCallback(async () => {
    const { start, end } = monthRange(view.year, view.month);
    const extendedEnd = new Date(end);
    extendedEnd.setDate(extendedEnd.getDate() + MAX_EXTRA_DAYS + 1);

    try {
      setLoading(true);
      setError("");
      const data = await getVehicleAvailability(
        vehicle.id,
        toDateKey(start),
        toDateKey(extendedEnd)
      );
      setAvailability(data);
    } catch (err) {
      setError(err.message || "Gagal memuat kalender.");
    } finally {
      setLoading(false);
    }
  }, [vehicle.id, view.year, view.month]);

  useEffect(() => {
    loadAvailability();
  }, [loadAvailability, refreshToken]);

  const dayMap = useMemo(() => {
    const map = {};
    (availability?.days || []).forEach((day) => {
      map[day.date] = day;
    });
    return map;
  }, [availability]);

  const bookings = useMemo(
    () =>
      (availability?.bookings || []).map((booking) => ({
        start: parseDateTime(booking.start_datetime),
        end: parseDateTime(booking.end_datetime),
        status: booking.status,
      })),
    [availability]
  );

  const vehicleInactive = availability && availability.vehicle_status !== "active";

  const isBlocked = useCallback(
    (start, end) => bookings.some((b) => overlaps(b.start, b.end, start, end)),
    [bookings]
  );

  // Masih ada slot kosong (minimal 30 menit) yang belum lewat?
  function hasFutureFreeSlot(day) {
    if (day.date !== todayKey) return day.free_slots.length > 0;

    const now = new Date();
    return day.free_slots.some(
      (slot) => combine(day.date, slot.end) - Math.max(now, combine(day.date, slot.start)) >= 30 * 60000
    );
  }

  function getDayState(dateKey) {
    const day = dayMap[dateKey];

    if (!day) return { disabled: true, className: "is-unknown" };
    if (dateKey < todayKey) return { disabled: true, className: "is-past", day };
    if (!day.is_operating_day) return { disabled: true, className: "is-closed", note: "Libur", day };
    if (day.is_maintenance) return { disabled: true, className: "is-maintenance", note: "Servis", day };
    if (day.is_full || !hasFutureFreeSlot(day)) {
      return {
        disabled: true,
        className: `is-full ${day.has_approved ? "is-approved" : day.has_pending ? "is-pending" : ""}`,
        note: "Penuh",
        day,
      };
    }

    const colorClass = day.has_approved
      ? "is-approved"
      : day.has_pending
        ? "is-pending"
        : "is-available";

    return { disabled: Boolean(vehicleInactive), className: colorClass, day };
  }

  // ----- Pilihan jam -----
  const startDay = startDate ? dayMap[startDate] : null;
  const endDayKey = multiDay ? endDate : startDate;
  const endDay = endDayKey ? dayMap[endDayKey] : null;

  const startOptions = useMemo(() => {
    if (!startDay?.is_operating_day) return [];
    const now = new Date();

    return timeOptions(startDay.open, startDay.close)
      .slice(0, -1) // jam tutup tidak bisa jadi waktu mulai
      .map((time) => {
        const moment = combine(startDay.date, time);
        const inBooking = bookings.some((b) => b.start <= moment && moment < b.end);
        return { time, disabled: moment < now || inBooking };
      });
  }, [startDay, bookings]);

  const endDateOptions = useMemo(() => {
    if (!startDate) return [];
    const options = [];
    const cursor = fromDateKey(startDate);

    for (let i = 1; i <= MAX_EXTRA_DAYS; i += 1) {
      cursor.setDate(cursor.getDate() + 1);
      const key = toDateKey(cursor);
      const day = dayMap[key];
      if (!day) break;
      if (day.is_maintenance) break; // tidak boleh melewati hari maintenance
      if (day.is_operating_day) options.push(key);
    }

    return options;
  }, [startDate, dayMap]);

  const endOptions = useMemo(() => {
    if (!startDay || !startTime || !endDay?.is_operating_day) return [];
    const start = combine(startDay.date, startTime);

    return timeOptions(endDay.open, endDay.close)
      .map((time) => ({ time, moment: combine(endDay.date, time) }))
      .filter(({ moment }) => moment > start)
      .map(({ time, moment }) => ({
        time,
        disabled: isBlocked(start, moment),
      }));
  }, [startDay, startTime, endDay, isBlocked]);

  // Laporkan pilihan ke form induk.
  useEffect(() => {
    if (startDate && startTime && endDayKey && endTime) {
      const start = combine(startDate, startTime);
      const end = combine(endDayKey, endTime);
      const valid = end > start && !isBlocked(start, end);

      onChange(
        valid
          ? { start_datetime: toLocalInputValue(start), end_datetime: toLocalInputValue(end) }
          : { start_datetime: "", end_datetime: "" }
      );
    } else {
      onChange({ start_datetime: "", end_datetime: "" });
    }
  }, [startDate, startTime, endDayKey, endTime, isBlocked, onChange]);

  function selectDate(dateKey) {
    setStartDate(dateKey);
    setStartTime("");
    setEndDate("");
    setEndTime("");
  }

  function changeMonth(step) {
    setView(({ year, month }) => {
      const next = new Date(year, month + step, 1);
      return { year: next.getFullYear(), month: next.getMonth() };
    });
  }

  // ----- Grid kalender -----
  const { start: monthStart, end: monthEnd } = monthRange(view.year, view.month);
  const leadingBlanks = (monthStart.getDay() + 6) % 7; // Senin = kolom pertama
  const cells = [
    ...Array.from({ length: leadingBlanks }, () => null),
    ...Array.from({ length: monthEnd.getDate() }, (_, i) =>
      toDateKey(new Date(view.year, view.month, i + 1))
    ),
  ];

  const isCurrentMonth =
    view.year === today.getFullYear() && view.month === today.getMonth();

  const monthLabel = monthStart.toLocaleDateString("id-ID", {
    month: "long",
    year: "numeric",
  });

  const selectedEndInvalid =
    startTime && endTime && endOptions.find((o) => o.time === endTime)?.disabled;

  return (
    <div className="availability">
      <div className="cal-card">
        <div className="cal-header">
          <button
            type="button"
            className="cal-nav"
            onClick={() => changeMonth(-1)}
            disabled={isCurrentMonth}
            aria-label="Bulan sebelumnya"
          >
            ‹
          </button>
          <strong>{monthLabel}</strong>
          <button
            type="button"
            className="cal-nav"
            onClick={() => changeMonth(1)}
            aria-label="Bulan berikutnya"
          >
            ›
          </button>
        </div>

        {vehicleInactive && (
          <div className="cal-alert">
            Kendaraan ini sedang tidak tersedia (inactive) sehingga belum dapat dibooking.
          </div>
        )}

        {error ? (
          <div className="cal-alert">
            {error}{" "}
            <button type="button" className="cal-link" onClick={loadAvailability}>
              Coba lagi
            </button>
          </div>
        ) : (
          <div className={`cal-grid ${loading ? "is-loading" : ""}`}>
            {WEEKDAYS.map((name) => (
              <div key={name} className="cal-weekday">{name}</div>
            ))}

            {cells.map((dateKey, index) => {
              if (!dateKey) return <div key={`blank-${index}`} />;

              const state = getDayState(dateKey);
              const dayNumber = Number(dateKey.slice(-2));

              return (
                <button
                  key={dateKey}
                  type="button"
                  className={`cal-day ${state.className} ${startDate === dateKey ? "is-selected" : ""} ${dateKey === todayKey ? "is-today" : ""}`}
                  disabled={state.disabled}
                  onClick={() => selectDate(dateKey)}
                  title={state.note || ""}
                >
                  <span className="cal-day-number">{dayNumber}</span>
                  {state.note ? (
                    <span className="cal-day-note">{state.note}</span>
                  ) : (
                    state.day && (state.day.has_pending || state.day.has_approved) && (
                      <span className="cal-dots">
                        {state.day.has_pending && <i className="dot-pending" />}
                        {state.day.has_approved && <i className="dot-approved" />}
                      </span>
                    )
                  )}
                </button>
              );
            })}
          </div>
        )}

        {/* Legenda tepat di bawah kalender */}
        <div className="cal-legend">
          <span><i className="legend-swatch pending" /> {CALENDAR_STATUS_LABELS.pending}</span>
          <span><i className="legend-swatch approved" /> {CALENDAR_STATUS_LABELS.approved}</span>
          <span><i className="legend-swatch available" /> {CALENDAR_STATUS_LABELS.available}</span>
          <span><i className="legend-swatch unavailable" /> Penuh / Libur</span>
        </div>
      </div>

      <div className="cal-side">
        {!startDay ? (
          <div className="cal-placeholder">
            <strong>Pilih tanggal mulai</strong>
            <p>
              Tanggal berwarna masih memiliki jam kosong. Jam operasional:
              Senin–Kamis 07.30–16.00, Jumat 07.00–15.30 WITA.
            </p>
          </div>
        ) : (
          <>
            <div className="cal-side-heading">
              <span className="eyebrow">JADWAL TANGGAL</span>
              <h3>{formatLongDate(startDay.date)}</h3>
              <small>Jam operasional {startDay.open}–{startDay.close} WITA</small>
            </div>

            <div className="slot-section">
              <p className="slot-title">Jam terisi</p>
              {startDay.booked_slots.length === 0 ? (
                <p className="slot-empty">Belum ada booking pada tanggal ini.</p>
              ) : (
                <ul className="slot-list">
                  {startDay.booked_slots.map((slot) => (
                    <li key={`${slot.start}-${slot.end}-${slot.status}`} className={`slot-item ${slot.status}`}>
                      <span>{slot.start}–{slot.end}</span>
                      <em>{CALENDAR_STATUS_LABELS[slot.status] || slot.status}</em>
                    </li>
                  ))}
                </ul>
              )}

              <p className="slot-title">Jam tersedia</p>
              <div className="slot-chips">
                {startDay.free_slots.map((slot) => (
                  <span key={`${slot.start}-${slot.end}`} className="slot-chip">
                    {slot.start}–{slot.end}
                  </span>
                ))}
              </div>
            </div>

            <div className="time-picker">
              <label>
                Jam mulai
                <select
                  required
                  value={startTime}
                  onChange={(e) => {
                    setStartTime(e.target.value);
                    setEndTime("");
                  }}
                >
                  <option value="">Pilih jam</option>
                  {startOptions.map((option) => (
                    <option key={option.time} value={option.time} disabled={option.disabled}>
                      {option.time}{option.disabled ? " (tidak tersedia)" : ""}
                    </option>
                  ))}
                </select>
              </label>

              <label className="multi-day-toggle">
                <input
                  type="checkbox"
                  checked={multiDay}
                  disabled={endDateOptions.length === 0}
                  onChange={(e) => {
                    setMultiDay(e.target.checked);
                    setEndDate("");
                    setEndTime("");
                  }}
                />
                Selesai di hari lain
              </label>

              {multiDay && (
                <label>
                  Tanggal selesai
                  <select
                    required
                    value={endDate}
                    onChange={(e) => {
                      setEndDate(e.target.value);
                      setEndTime("");
                    }}
                  >
                    <option value="">Pilih tanggal</option>
                    {endDateOptions.map((key) => (
                      <option key={key} value={key}>{formatShortDate(key)}</option>
                    ))}
                  </select>
                </label>
              )}

              <label>
                Jam selesai
                <select
                  required
                  value={endTime}
                  disabled={!startTime || (multiDay && !endDate)}
                  onChange={(e) => setEndTime(e.target.value)}
                >
                  <option value="">Pilih jam</option>
                  {endOptions.map((option) => (
                    <option key={option.time} value={option.time} disabled={option.disabled}>
                      {option.time}{option.disabled ? " (bentrok)" : ""}
                    </option>
                  ))}
                </select>
              </label>
            </div>

            {selectedEndInvalid && (
              <div className="cal-alert">
                Jadwal yang dipilih sudah tidak tersedia. Silakan pilih jam lain.
              </div>
            )}
          </>
        )}
      </div>
    </div>
  );
}
