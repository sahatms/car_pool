// Utilitas jadwal untuk kalender ketersediaan.

export const SLOT_MINUTES = 30;

export function pad(value) {
  return String(value).padStart(2, "0");
}

export function toDateKey(date) {
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`;
}

export function fromDateKey(key) {
  const [y, m, d] = key.split("-").map(Number);
  return new Date(y, m - 1, d);
}

export function timeToMinutes(time) {
  const [h, m] = time.split(":").map(Number);
  return h * 60 + m;
}

export function minutesToTime(minutes) {
  return `${pad(Math.floor(minutes / 60))}:${pad(minutes % 60)}`;
}

// Gabungkan tanggal (YYYY-MM-DD) dan jam (HH:mm) menjadi Date lokal.
export function combine(dateKey, time) {
  const date = fromDateKey(dateKey);
  const [h, m] = time.split(":").map(Number);
  date.setHours(h, m, 0, 0);
  return date;
}

// Format untuk dikirim ke backend: "YYYY-MM-DDTHH:mm".
export function toLocalInputValue(date) {
  return `${toDateKey(date)}T${pad(date.getHours())}:${pad(date.getMinutes())}`;
}

// Interval bertabrakan: existing_start < requested_end && existing_end > requested_start.
export function overlaps(startA, endA, startB, endB) {
  return startA < endB && endA > startB;
}

// Daftar jam (HH:mm) dalam jam operasional dengan kelipatan SLOT_MINUTES.
export function timeOptions(open, close) {
  const options = [];

  for (let m = timeToMinutes(open); m <= timeToMinutes(close); m += SLOT_MINUTES) {
    options.push(minutesToTime(m));
  }

  // Pastikan jam tutup selalu ada (mis. 15:30 / 16:00).
  if (options[options.length - 1] !== close) options.push(close);

  return options;
}

export function monthRange(year, month) {
  const start = new Date(year, month, 1);
  const end = new Date(year, month + 1, 0);
  return { start, end, startKey: toDateKey(start), endKey: toDateKey(end) };
}
