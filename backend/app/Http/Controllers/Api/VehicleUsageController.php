<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\Booking;
use App\Models\Vehicle;
use App\Models\VehicleUsage;
use App\Services\VehicleOdometerService;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Illuminate\Validation\ValidationException;
use Carbon\Carbon;

class VehicleUsageController extends Controller
{
    public function store(
    Request $request,
    string $id,
    VehicleOdometerService $odometerService
    )
    {
        $validated = $request->validate([
            'actual_start_datetime' => ['required', 'date'],
            'odometer_start' => ['required', 'integer', 'min:0'],
            'usage_notes' => ['nullable', 'string'],
        ]);

        $usage = DB::transaction(function () use (
            $validated,
            $id,
            $request,
            $odometerService
        ) {

            $booking = Booking::whereKey($id)
                ->lockForUpdate()
                ->firstOrFail();

            if ($booking->status !== Booking::STATUS_APPROVED) {
                throw ValidationException::withMessages([
                    'booking' => [
                        'Penggunaan kendaraan hanya dapat dicatat untuk booking yang sudah disetujui (approved).',
                    ],
                ]);
            }

            $vehicle = Vehicle::whereKey($booking->vehicle_id)
                ->lockForUpdate()
                ->firstOrFail();

            if ($vehicle->status !== Vehicle::STATUS_ACTIVE) {
                throw ValidationException::withMessages([
                    'booking' => [
                        'Kendaraan sedang tidak aktif (inactive) sehingga tidak dapat digunakan.',
                    ],
                ]);
            }

            // Kendaraan belum dikembalikan dari peminjaman sebelumnya
            // (misalnya terlambat kembali) -> jangan dicatat dua kali keluar.
            $openUsage = VehicleUsage::whereHas(
                'booking',
                fn ($query) => $query->where('vehicle_id', $vehicle->id)
            )
                ->whereDoesntHave('vehicleReturn')
                ->with('booking:id,booking_code')
                ->first();

            if ($openUsage !== null) {
                throw ValidationException::withMessages([
                    'booking' => [
                        "Kendaraan masih digunakan pada booking {$openUsage->booking->booking_code} dan belum dikembalikan.",
                    ],
                ]);
            }

            $latestOdometer = $odometerService->getLatestOdometer($vehicle);

            if (
                $latestOdometer !== null &&
                $validated['odometer_start'] < $latestOdometer
            ) {
                throw ValidationException::withMessages([
                    'odometer_start' => [
                        "Odometer awal tidak boleh lebih kecil dari catatan terakhir ({$latestOdometer} km).",
                    ],
                ]);
            }

            $actualStart = Carbon::parse($validated['actual_start_datetime']);

            if (
                $actualStart->lt($booking->start_datetime) ||
                $actualStart->gt($booking->end_datetime)
            ) {
                throw ValidationException::withMessages([
                    'actual_start_datetime' => [
                        'Waktu mulai penggunaan harus berada dalam rentang jadwal booking.',
                    ],
                ]);
            }

            if (VehicleUsage::where('booking_id', $booking->id)->exists()) {
                throw ValidationException::withMessages([
                    'booking' => [
                        'Data penggunaan untuk booking ini sudah pernah dicatat.',
                    ],
                ]);
            }

            return VehicleUsage::create([
                'booking_id' => $booking->id,
                'actual_start_datetime' => $validated['actual_start_datetime'],
                'odometer_start' => $validated['odometer_start'],
                'usage_notes' => $validated['usage_notes'] ?? null,
                'recorded_by' => $request->user()->id,
            ]);
        });

        return response()->json([
            'message' => 'Data penggunaan kendaraan berhasil dicatat.',
            'data' => $usage->load('booking'),
        ], 201);
    }
}
