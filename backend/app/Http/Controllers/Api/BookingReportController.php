<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\Booking;
use App\Models\Vehicle;
use Barryvdh\DomPDF\Facade\Pdf;
use Carbon\Carbon;
use Illuminate\Http\Request;
use Illuminate\Validation\Rule;

class BookingReportController extends Controller
{
    private const STATUS_LABELS = [
        'pending' => 'Menunggu Persetujuan',
        'approved' => 'Sudah di Booking',
        'completed' => 'Selesai',
        'cancelled' => 'Dibatalkan',
    ];

    /**
     * ADMIN: laporan rekap booking per periode (PDF).
     * GET /reports/bookings/pdf?start_date=&end_date=&vehicle_id=&status=
     */
    public function pdf(Request $request)
    {
        $validated = $request->validate([
            'start_date' => ['required', 'date_format:Y-m-d'],
            'end_date' => ['required', 'date_format:Y-m-d', 'after_or_equal:start_date'],
            'vehicle_id' => ['nullable', 'integer', 'exists:vehicles,id'],
            'status' => [
                'nullable',
                Rule::in(array_keys(self::STATUS_LABELS)),
            ],
        ]);

        $start = Carbon::parse($validated['start_date'])->startOfDay();
        $end = Carbon::parse($validated['end_date'])->endOfDay();

        $bookings = Booking::with([
            'borrower',
            'vehicle',
            'vehicleUsage.vehicleReturn',
        ])
            ->where('start_datetime', '<=', $end)
            ->where('end_datetime', '>=', $start)
            ->when(
                $validated['vehicle_id'] ?? null,
                fn ($query, $id) => $query->where('vehicle_id', $id)
            )
            ->when(
                $validated['status'] ?? null,
                fn ($query, $status) => $query->where('status', $status)
            )
            ->orderBy('start_datetime')
            ->get();

        $rows = $bookings->map(function (Booking $booking) {
            $usage = $booking->vehicleUsage;
            $return = $usage?->vehicleReturn;

            $distance = ($usage && $return)
                ? max(0, $return->odometer_end - $usage->odometer_start)
                : null;

            return [
                'code' => $booking->booking_code,
                'start' => $booking->start_datetime,
                'end' => $booking->end_datetime,
                'vehicle' => trim(($booking->vehicle->brand ?? '-')
                    . ' · ' . ($booking->vehicle->license_plate ?? '')),
                'vehicle_id' => $booking->vehicle_id,
                'borrower' => $booking->borrower->full_name ?? '-',
                'department' => $booking->borrower->department ?? '-',
                'destination' => $booking->destination,
                'status' => $booking->status,
                'status_label' => self::STATUS_LABELS[$booking->status]
                    ?? ucfirst($booking->status),
                'distance' => $distance,
                'hours' => round(
                    $booking->start_datetime->diffInMinutes($booking->end_datetime) / 60,
                    1
                ),
            ];
        });

        $statusSummary = collect(self::STATUS_LABELS)
            ->map(fn ($label, $status) => [
                'status' => $status,
                'label' => $label,
                'count' => $rows->where('status', $status)->count(),
            ])
            ->values();

        // Rekap per kendaraan: booking dibatalkan tidak dihitung pemakaian.
        $vehicleSummary = $rows
            ->where('status', '!=', 'cancelled')
            ->groupBy('vehicle_id')
            ->map(fn ($items) => [
                'vehicle' => $items->first()['vehicle'],
                'bookings' => $items->count(),
                'completed' => $items->where('status', 'completed')->count(),
                'hours' => round($items->sum('hours'), 1),
                'distance' => $items->sum(fn ($item) => $item['distance'] ?? 0),
            ])
            ->sortByDesc('bookings')
            ->values();

        $vehicleName = isset($validated['vehicle_id'])
            ? optional(Vehicle::find($validated['vehicle_id']), fn ($vehicle) =>
                "{$vehicle->brand} ({$vehicle->license_plate})")
            : 'Semua kendaraan';

        $pdf = Pdf::loadView('pdf.laporan-booking', [
            'rows' => $rows,
            'statusSummary' => $statusSummary,
            'vehicleSummary' => $vehicleSummary,
            'periodStart' => $start,
            'periodEnd' => $end,
            'vehicleName' => $vehicleName,
            'statusFilter' => isset($validated['status'])
                ? self::STATUS_LABELS[$validated['status']]
                : 'Semua status',
            'totalDistance' => $rows->sum(fn ($row) => $row['distance'] ?? 0),
            'printedBy' => $request->user()->name ?? '-',
            'printedAt' => now(),
        ])->setPaper('a4', 'landscape');

        return $pdf->download(
            'Laporan-Booking-' . $start->format('Ymd')
            . '-' . $end->format('Ymd') . '.pdf'
        );
    }
}
