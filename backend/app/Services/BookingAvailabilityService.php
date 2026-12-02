<?php

namespace App\Services;

use App\Models\Booking;
use App\Models\Vehicle;
use App\Models\VehicleMaintenance;
use Carbon\Carbon;
use Carbon\CarbonInterface;
use Illuminate\Support\Collection;
use Illuminate\Validation\ValidationException;

/**
 * Sumber tunggal aturan ketersediaan kendaraan:
 * jam operasional, bentrok booking, dan bentrok maintenance.
 */
class BookingAvailabilityService
{
    public const ACTIVE_MAINTENANCE_STATUSES = ['scheduled', 'in_progress'];

    private const DAY_NAMES = [
        1 => 'Senin',
        2 => 'Selasa',
        3 => 'Rabu',
        4 => 'Kamis',
        5 => 'Jumat',
        6 => 'Sabtu',
        7 => 'Minggu',
    ];

    /**
     * Jam operasional dari config/carpool.php.
     *
     * @return array<int, array{open: string, close: string}>
     */
    public function operatingHours(): array
    {
        return config('carpool.operating_hours', []);
    }

    /**
     * Jam operasional untuk respons API, dengan nama hari.
     */
    public function operatingHoursPayload(): array
    {
        $payload = [];

        foreach (self::DAY_NAMES as $isoDay => $name) {
            $hours = $this->operatingHours()[$isoDay] ?? null;

            $payload[] = [
                'day' => $isoDay,
                'day_name' => $name,
                'is_open' => $hours !== null,
                'open' => $hours['open'] ?? null,
                'close' => $hours['close'] ?? null,
            ];
        }

        return $payload;
    }

    /**
     * Jam buka & tutup pada tanggal tertentu, atau null jika libur.
     *
     * @return array{0: Carbon, 1: Carbon}|null
     */
    public function operatingWindow(CarbonInterface $date): ?array
    {
        $hours = $this->operatingHours()[$date->isoWeekday()] ?? null;

        if ($hours === null) {
            return null;
        }

        $day = $date->copy()->startOfDay();

        return [
            Carbon::parse($day->format('Y-m-d') . ' ' . $hours['open']),
            Carbon::parse($day->format('Y-m-d') . ' ' . $hours['close']),
        ];
    }

    /**
     * Waktu mulai dan selesai harus berada di dalam jam operasional
     * hari masing-masing. Booking lebih dari satu hari diperbolehkan.
     */
    public function assertWithinOperatingHours(
        CarbonInterface $start,
        CarbonInterface $end
    ): void {
        $this->assertPointWithinOperatingHours($start, 'start_datetime', 'mulai', true);
        $this->assertPointWithinOperatingHours($end, 'end_datetime', 'selesai', false);
    }

    private function assertPointWithinOperatingHours(
        CarbonInterface $moment,
        string $field,
        string $label,
        bool $isStart
    ): void {
        $window = $this->operatingWindow($moment);

        if ($window === null) {
            throw ValidationException::withMessages([
                $field => [
                    "Waktu {$label} jatuh pada hari "
                    . self::DAY_NAMES[$moment->isoWeekday()]
                    . ', di luar hari operasional (Senin–Jumat).',
                ],
            ]);
        }

        [$open, $close] = $window;

        $valid = $isStart
            ? $moment->gte($open) && $moment->lt($close)
            : $moment->gt($open) && $moment->lte($close);

        if (!$valid) {
            throw ValidationException::withMessages([
                $field => [
                    "Waktu {$label} harus berada dalam jam operasional "
                    . self::DAY_NAMES[$moment->isoWeekday()]
                    . " ({$open->format('H:i')}–{$close->format('H:i')} WITA).",
                ],
            ]);
        }
    }

    /**
     * Ada booking pending/approved yang bertabrakan?
     */
    public function hasBookingConflict(
        int $vehicleId,
        CarbonInterface $start,
        CarbonInterface $end,
        ?int $ignoreBookingId = null
    ): bool {
        return Booking::overlapping($vehicleId, $start, $end)
            ->when(
                $ignoreBookingId,
                fn ($query) => $query->whereKeyNot($ignoreBookingId)
            )
            ->exists();
    }

    /**
     * Ada maintenance aktif (scheduled / in_progress) yang beririsan tanggal?
     */
    public function hasMaintenanceConflict(
        int $vehicleId,
        CarbonInterface $start,
        CarbonInterface $end
    ): bool {
        return VehicleMaintenance::where('vehicle_id', $vehicleId)
            ->whereIn('status', self::ACTIVE_MAINTENANCE_STATUSES)
            ->whereDate('start_date', '<=', $end->format('Y-m-d'))
            ->where(function ($query) use ($start) {
                $query->whereNull('end_date')
                    ->orWhereDate('end_date', '>=', $start->format('Y-m-d'));
            })
            ->exists();
    }

    /**
     * Kendaraan sedang menjalani maintenance hari ini:
     * status in_progress, atau scheduled yang tanggal mulainya sudah tiba.
     */
    public function isUnderMaintenanceNow(Vehicle $vehicle): bool
    {
        $today = now()->format('Y-m-d');

        return VehicleMaintenance::where('vehicle_id', $vehicle->id)
            ->where(function ($query) use ($today) {
                $query->where('status', 'in_progress')
                    ->orWhere(function ($query) use ($today) {
                        $query->where('status', 'scheduled')
                            ->whereDate('start_date', '<=', $today)
                            ->where(function ($query) use ($today) {
                                $query->whereNull('end_date')
                                    ->orWhereDate('end_date', '>=', $today);
                            });
                    });
            })
            ->exists();
    }

    /**
     * Data kalender ketersediaan satu kendaraan untuk rentang tanggal.
     * Tidak memuat data pribadi peminjam.
     */
    public function calendar(
        Vehicle $vehicle,
        CarbonInterface $startDate,
        CarbonInterface $endDate
    ): array {
        $rangeStart = $startDate->copy()->startOfDay();
        $rangeEnd = $endDate->copy()->endOfDay();

        $bookings = Booking::query()
            ->where('vehicle_id', $vehicle->id)
            ->whereIn('status', Booking::SCHEDULE_LOCKING_STATUSES)
            ->where('start_datetime', '<', $rangeEnd)
            ->where('end_datetime', '>', $rangeStart)
            ->orderBy('start_datetime')
            ->get(['start_datetime', 'end_datetime', 'status']);

        $maintenances = VehicleMaintenance::query()
            ->where('vehicle_id', $vehicle->id)
            ->whereIn('status', self::ACTIVE_MAINTENANCE_STATUSES)
            ->whereDate('start_date', '<=', $rangeEnd->format('Y-m-d'))
            ->where(function ($query) use ($rangeStart) {
                $query->whereNull('end_date')
                    ->orWhereDate('end_date', '>=', $rangeStart->format('Y-m-d'));
            })
            ->orderBy('start_date')
            ->get(['start_date', 'end_date', 'status']);

        $days = [];

        for (
            $date = $rangeStart->copy();
            $date->lte($rangeEnd);
            $date->addDay()
        ) {
            $days[] = $this->describeDay($date, $bookings, $maintenances);
        }

        return [
            'vehicle_id' => $vehicle->id,
            'vehicle_status' => $vehicle->status,
            'start_date' => $rangeStart->format('Y-m-d'),
            'end_date' => $rangeEnd->format('Y-m-d'),
            'timezone' => config('app.timezone'),
            'operating_hours' => $this->operatingHoursPayload(),
            'bookings' => $bookings->map(fn (Booking $booking) => [
                'start_datetime' => $booking->start_datetime->format('Y-m-d H:i:s'),
                'end_datetime' => $booking->end_datetime->format('Y-m-d H:i:s'),
                'status' => $booking->status,
            ])->values(),
            'maintenances' => $maintenances->map(fn ($maintenance) => [
                'start_date' => $maintenance->start_date->format('Y-m-d'),
                'end_date' => $maintenance->end_date?->format('Y-m-d'),
                'status' => $maintenance->status,
            ])->values(),
            'days' => $days,
        ];
    }

    /**
     * Ringkasan satu tanggal: slot terisi, slot kosong, dan apakah penuh.
     */
    private function describeDay(
        Carbon $date,
        Collection $bookings,
        Collection $maintenances
    ): array {
        $dateString = $date->format('Y-m-d');
        $window = $this->operatingWindow($date);

        $base = [
            'date' => $dateString,
            'is_operating_day' => $window !== null,
            'open' => $window ? $window[0]->format('H:i') : null,
            'close' => $window ? $window[1]->format('H:i') : null,
            'has_pending' => false,
            'has_approved' => false,
            'is_maintenance' => false,
            'is_full' => false,
            'booked_slots' => [],
            'free_slots' => [],
        ];

        if ($window === null) {
            return $base;
        }

        [$open, $close] = $window;

        $underMaintenance = $maintenances->contains(
            fn ($maintenance) =>
                $maintenance->start_date->format('Y-m-d') <= $dateString
                && (
                    $maintenance->end_date === null
                    || $maintenance->end_date->format('Y-m-d') >= $dateString
                )
        );

        if ($underMaintenance) {
            return array_merge($base, [
                'is_maintenance' => true,
                'is_full' => true,
            ]);
        }

        // Potong setiap booking ke dalam jam operasional hari ini.
        $slots = $bookings
            ->filter(fn (Booking $booking) =>
                $booking->start_datetime->lt($close)
                && $booking->end_datetime->gt($open))
            ->map(fn (Booking $booking) => [
                'start' => $booking->start_datetime->max($open),
                'end' => $booking->end_datetime->min($close),
                'status' => $booking->status,
            ])
            ->sortBy(fn ($slot) => $slot['start']->timestamp)
            ->values();

        // Cari celah kosong di antara slot terisi.
        $freeSlots = [];
        $cursor = $open->copy();

        foreach ($slots as $slot) {
            if ($slot['start']->gt($cursor)) {
                $freeSlots[] = [
                    'start' => $cursor->format('H:i'),
                    'end' => $slot['start']->format('H:i'),
                ];
            }

            if ($slot['end']->gt($cursor)) {
                $cursor = $slot['end']->copy();
            }
        }

        if ($cursor->lt($close)) {
            $freeSlots[] = [
                'start' => $cursor->format('H:i'),
                'end' => $close->format('H:i'),
            ];
        }

        return array_merge($base, [
            'has_pending' => $slots->contains('status', Booking::STATUS_PENDING),
            'has_approved' => $slots->contains('status', Booking::STATUS_APPROVED),
            'is_full' => count($freeSlots) === 0,
            'booked_slots' => $slots->map(fn ($slot) => [
                'start' => $slot['start']->format('H:i'),
                'end' => $slot['end']->format('H:i'),
                'status' => $slot['status'],
            ])->all(),
            'free_slots' => $freeSlots,
        ]);
    }
}
