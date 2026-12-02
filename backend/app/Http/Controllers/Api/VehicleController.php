<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\Vehicle;
use App\Models\Booking;
use App\Services\BookingAvailabilityService;
use Carbon\Carbon;
use Illuminate\Http\Request;
use Illuminate\Validation\Rule;
use Illuminate\Validation\ValidationException;

class VehicleController extends Controller
{
    public function index()
    {
        $vehicles = Vehicle::latest()->get();

        return response()->json([
            'message' => 'Daftar kendaraan berhasil diambil.',
            'data' => $vehicles,
        ]);
    }

    public function store(Request $request)
    {
        $validated = $request->validate([
            'vehicle_type' => [
                'required',
                Rule::in(['2_wheels', '4_wheels', '6_wheels']),
            ],
            'vehicle_category' => ['required', 'string', 'max:100'],
            'brand' => ['required', 'string', 'max:100'],
            'license_plate' => [
                'required',
                'string',
                'max:20',
                'unique:vehicles,license_plate',
            ],
            'registered_owner' => ['required', 'string', 'max:150'],
            'ownership_status' => [
                'required',
                Rule::in(['company_owned', 'rented', 'borrowed']),
            ],
            'photo' => ['nullable', 'string', 'max:255'],
        ]);

        $validated['status'] = 'active';

        $vehicle = Vehicle::create($validated);

        return response()->json([
            'message' => 'Kendaraan berhasil ditambahkan.',
            'data' => $vehicle,
        ], 201);
    }

    public function show(string $id)
    {
        $vehicle = Vehicle::findOrFail($id);

        return response()->json([
            'message' => 'Detail kendaraan berhasil diambil.',
            'data' => $vehicle,
        ]);
    }

    public function update(
        Request $request,
        string $id,
        BookingAvailabilityService $availability
    ) {
        $vehicle = Vehicle::findOrFail($id);

        $validated = $request->validate([
            'vehicle_type' => [
                'sometimes',
                Rule::in(['2_wheels', '4_wheels', '6_wheels']),
            ],
            'vehicle_category' => ['sometimes', 'required', 'string', 'max:100'],
            'brand' => ['sometimes', 'required', 'string', 'max:100'],
            'license_plate' => [
                'sometimes',
                'required',
                'string',
                'max:20',
                Rule::unique('vehicles', 'license_plate')->ignore($vehicle->id),
            ],
            'registered_owner' => ['sometimes', 'required', 'string', 'max:150'],
            'ownership_status' => [
                'sometimes',
                Rule::in(['company_owned', 'rented', 'borrowed']),
            ],
            'status' => [
                'sometimes',
                Rule::in(['active', 'inactive']),
            ],
            'photo' => ['nullable', 'string', 'max:255'],
        ]);

        $affectedBookings = 0;

        if (
            isset($validated['status'])
            && $validated['status'] !== $vehicle->status
        ) {
            if ($validated['status'] === Vehicle::STATUS_ACTIVE) {
                if ($availability->isUnderMaintenanceNow($vehicle)) {
                    throw ValidationException::withMessages([
                        'status' => [
                            'Kendaraan tidak dapat diaktifkan karena masih menjalani maintenance. Selesaikan atau batalkan maintenance terlebih dahulu.',
                        ],
                    ]);
                }
            } else {
                // Booking yang sudah ada tetap tersimpan; admin perlu
                // meninjau dan membatalkannya bila diperlukan.
                $affectedBookings = Booking::where('vehicle_id', $vehicle->id)
                    ->whereIn('status', Booking::SCHEDULE_LOCKING_STATUSES)
                    ->where('end_datetime', '>', now())
                    ->count();
            }
        }

        $vehicle->update($validated);

        $message = 'Kendaraan berhasil diperbarui.';

        if ($affectedBookings > 0) {
            $message .= " Perhatian: terdapat {$affectedBookings} booking pending/approved mendatang untuk kendaraan ini. Tinjau dan batalkan bila perlu.";
        }

        return response()->json([
            'message' => $message,
            'data' => $vehicle->fresh(),
            'affected_bookings' => $affectedBookings,
        ]);
    }

    /**
     * PUBLIK: kalender ketersediaan kendaraan.
     * GET /vehicles/{id}/availability?start_date=YYYY-MM-DD&end_date=YYYY-MM-DD
     * Default: bulan berjalan.
     */
    public function availability(
        Request $request,
        string $id,
        BookingAvailabilityService $availability
    ) {
        $validated = $request->validate([
            'start_date' => ['nullable', 'date_format:Y-m-d'],
            'end_date' => [
                'nullable',
                'date_format:Y-m-d',
                'after_or_equal:start_date',
            ],
        ]);

        $vehicle = Vehicle::findOrFail($id);

        $startDate = isset($validated['start_date'])
            ? Carbon::parse($validated['start_date'])
            : now()->startOfMonth();

        $endDate = isset($validated['end_date'])
            ? Carbon::parse($validated['end_date'])
            : $startDate->copy()->endOfMonth();

        $maxDays = (int) config('carpool.availability_max_range_days', 62);

        if ($startDate->diffInDays($endDate) + 1 > $maxDays) {
            throw ValidationException::withMessages([
                'end_date' => [
                    "Rentang tanggal maksimal {$maxDays} hari.",
                ],
            ]);
        }

        return response()->json(
            $availability->calendar($vehicle, $startDate, $endDate)
        );
    }

    public function destroy(string $id)
    {
        $vehicle = Vehicle::findOrFail($id);

        $hasBookings = Booking::where('vehicle_id', $vehicle->id)
            ->exists();

        if ($hasBookings) {
            throw ValidationException::withMessages([
                'vehicle' => [
                    'Kendaraan tidak dapat dihapus karena sudah memiliki riwayat booking.',
                ],
            ]);
        }

        if ($vehicle->maintenances()->exists()) {
            throw ValidationException::withMessages([
                'vehicle' => [
                    'Kendaraan tidak dapat dihapus karena sudah memiliki riwayat maintenance.',
                ],
            ]);
        }

        $vehicle->delete();

        return response()->json([
            'message' => 'Kendaraan berhasil dihapus.',
        ]);
    }
}
