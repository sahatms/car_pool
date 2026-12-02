<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\Booking;
use App\Models\Borrower;
use App\Models\Vehicle;
use App\Services\BookingAvailabilityService;
use Barryvdh\DomPDF\Facade\Pdf;
use Carbon\Carbon;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Storage;
use Illuminate\Support\Str;
use Illuminate\Validation\Rule;
use Illuminate\Validation\ValidationException;

class BookingController extends Controller
{
    /**
     * Relasi yang dimuat untuk daftar & detail booking admin.
     */
    private const ADMIN_RELATIONS = [
        'borrower',
        'vehicle',
        'vehicleUsage.vehicleReturn',
        'approvedBy:id,name',
        'cancelledBy:id,name',
    ];

    public function __construct(
        private BookingAvailabilityService $availability
    ) {
    }

    /**
     * ADMIN: daftar booking (filter opsional: status, vehicle_id,
     * start_date, end_date).
     */
    public function index(Request $request)
    {
        $validated = $request->validate([
            'status' => [
                'nullable',
                Rule::in(['pending', 'approved', 'cancelled', 'completed']),
            ],
            'vehicle_id' => ['nullable', 'integer'],
            'start_date' => ['nullable', 'date'],
            'end_date' => ['nullable', 'date', 'after_or_equal:start_date'],
        ]);

        $bookings = Booking::with(self::ADMIN_RELATIONS)
            ->when(
                $validated['status'] ?? null,
                fn ($query, $status) => $query->where('status', $status)
            )
            ->when(
                $validated['vehicle_id'] ?? null,
                fn ($query, $vehicleId) => $query->where('vehicle_id', $vehicleId)
            )
            ->when(
                $validated['start_date'] ?? null,
                fn ($query, $date) => $query->where(
                    'end_datetime',
                    '>=',
                    Carbon::parse($date)->startOfDay()
                )
            )
            ->when(
                $validated['end_date'] ?? null,
                fn ($query, $date) => $query->where(
                    'start_datetime',
                    '<=',
                    Carbon::parse($date)->endOfDay()
                )
            )
            ->latest()
            ->get();

        return response()->json([
            'message' => 'Daftar booking berhasil diambil.',
            'data' => $bookings,
        ]);
    }

    /**
     * PUBLIK: user mengajukan booking. Booking baru selalu pending dan
     * langsung mengunci jadwal. Status kendaraan tidak diubah.
     */
    public function store(Request $request)
    {
        $validated = $request->validate([
            // Identitas peminjam
            'full_name' => ['required', 'string', 'max:150'],
            'employee_number' => ['nullable', 'string', 'max:50'],
            'department' => ['required', 'string', 'max:100'],
            'phone_number' => ['required', 'string', 'max:20'],

            // Data booking
            'vehicle_id' => [
                'required',
                'integer',
                'exists:vehicles,id',
            ],
            'start_datetime' => [
                'required',
                'date',
                'after_or_equal:now',
            ],
            'end_datetime' => [
                'required',
                'date',
                'after:start_datetime',
            ],
            'destination' => ['required', 'string', 'max:255'],
            'purpose' => ['required', 'string', 'max:1000'],
            'passenger_count' => ['required', 'integer', 'min:1', 'max:100'],
            'driver_name' => ['required', 'string', 'max:150'],
        ]);

        $start = Carbon::parse($validated['start_datetime'])->seconds(0);
        $end = Carbon::parse($validated['end_datetime'])->seconds(0);

        $this->availability->assertWithinOperatingHours($start, $end);

        // Selfie bersifat opsional (fitur lama tetap didukung).
        $selfiePath = null;

        if ($request->hasFile('selfie')) {
            $selfiePath = $request->file('selfie')
                ->store('borrowers/selfies', 'public');
        }

        try {
            $booking = DB::transaction(function () use (
                $validated,
                $selfiePath,
                $start,
                $end
            ) {
                // Mengunci baris kendaraan agar pengajuan bersamaan untuk
                // kendaraan yang sama diproses bergiliran (anti double booking).
                $vehicle = Vehicle::whereKey($validated['vehicle_id'])
                    ->lockForUpdate()
                    ->firstOrFail();

                if ($vehicle->status !== Vehicle::STATUS_ACTIVE) {
                    throw ValidationException::withMessages([
                        'vehicle_id' => [
                            'Kendaraan sedang tidak aktif dan tidak dapat dibooking.',
                        ],
                    ]);
                }

                if ($this->availability->hasBookingConflict($vehicle->id, $start, $end)) {
                    throw ValidationException::withMessages([
                        'start_datetime' => [
                            'Jadwal bentrok: kendaraan sudah dibooking pada rentang waktu tersebut. Silakan pilih waktu lain.',
                        ],
                    ]);
                }

                if ($this->availability->hasMaintenanceConflict($vehicle->id, $start, $end)) {
                    throw ValidationException::withMessages([
                        'start_datetime' => [
                            'Kendaraan dijadwalkan maintenance pada tanggal tersebut.',
                        ],
                    ]);
                }

                $borrower = Borrower::create([
                    'full_name' => $validated['full_name'],
                    'employee_number' => $validated['employee_number'] ?? null,
                    'department' => $validated['department'],
                    'phone_number' => $validated['phone_number'],
                    'selfie_path' => $selfiePath,
                ]);

                $booking = Booking::create([
                    'booking_code' => 'BK-' . now()->format('YmdHis')
                        . '-' . Str::upper(Str::random(5)),
                    'borrower_id' => $borrower->id,
                    'vehicle_id' => $vehicle->id,
                    'start_datetime' => $start,
                    'end_datetime' => $end,
                    'destination' => $validated['destination'],
                    'purpose' => $validated['purpose'],
                    'passenger_count' => $validated['passenger_count'],
                    'driver_name' => $validated['driver_name'],
                    'status' => Booking::STATUS_PENDING,
                ]);

                $booking->download_token = Str::random(64);
                $booking->save();

                return $booking;
            });
        } catch (\Throwable $e) {
            if ($selfiePath !== null) {
                Storage::disk('public')->delete($selfiePath);
            }

            throw $e;
        }

        return response()->json([
            'message' => 'Pengajuan booking berhasil dibuat dan menunggu persetujuan admin.',
            'data' => $booking->load(['borrower', 'vehicle']),
            // Token akses publik untuk unduh Model C & cek status di Riwayat.
            'access_token' => $booking->download_token,
            'download_url' => route('bookings.pdf', [
                'id' => $booking->id,
                'token' => $booking->download_token,
            ]),
            'track_url' => route('bookings.track', [
                'id' => $booking->id,
                'token' => $booking->download_token,
            ]),
        ], 201);
    }

    /**
     * ADMIN: detail booking.
     */
    public function show(string $id)
    {
        $booking = Booking::with(self::ADMIN_RELATIONS)->findOrFail($id);

        return response()->json([
            'message' => 'Detail booking berhasil diambil.',
            'data' => $booking,
        ]);
    }

    /**
     * PUBLIK: status satu booking untuk halaman Riwayat user.
     * Hanya bisa diakses dengan token booking tersebut.
     */
    public function track(string $id, string $token)
    {
        $booking = Booking::with('vehicle:id,brand,license_plate,vehicle_category')
            ->whereKey($id)
            ->where('download_token', $token)
            ->firstOrFail();

        return response()->json([
            'message' => 'Status booking berhasil diambil.',
            'data' => [
                'id' => $booking->id,
                'booking_code' => $booking->booking_code,
                'status' => $booking->status,
                'vehicle' => $booking->vehicle,
                'start_datetime' => $booking->start_datetime->format('Y-m-d H:i:s'),
                'end_datetime' => $booking->end_datetime->format('Y-m-d H:i:s'),
                'destination' => $booking->destination,
                'cancellation_reason' => $booking->cancellation_reason,
                'created_at' => $booking->created_at?->format('Y-m-d H:i:s'),
                'download_url' => route('bookings.pdf', [
                    'id' => $booking->id,
                    'token' => $token,
                ]),
            ],
        ]);
    }

    /**
     * ADMIN: menyetujui booking pending setelah dokumen Model C yang
     * sudah ditandatangani diterima.
     */
    public function approve(Request $request, string $id)
    {
        $validated = $request->validate([
            'document_received' => ['accepted'],
            'admin_notes' => ['nullable', 'string', 'max:1000'],
        ], [
            'document_received.accepted' =>
                'Konfirmasi bahwa dokumen Model C yang sudah ditandatangani telah diterima.',
        ]);

        $booking = DB::transaction(function () use ($id, $validated, $request) {
            $booking = Booking::whereKey($id)->lockForUpdate()->firstOrFail();

            if ($booking->status !== Booking::STATUS_PENDING) {
                throw ValidationException::withMessages([
                    'status' => [
                        $this->statusMessage($booking->status, 'disetujui'),
                    ],
                ]);
            }

            $vehicle = Vehicle::whereKey($booking->vehicle_id)
                ->lockForUpdate()
                ->firstOrFail();

            if ($vehicle->status !== Vehicle::STATUS_ACTIVE) {
                throw ValidationException::withMessages([
                    'status' => [
                        'Kendaraan sedang tidak aktif. Batalkan booking ini atau aktifkan kendaraan terlebih dahulu.',
                    ],
                ]);
            }

            $booking->update([
                'status' => Booking::STATUS_APPROVED,
                'approved_by' => $request->user()->id,
                'approved_at' => now(),
                'processed_by' => $request->user()->id,
                'document_printed_at' => now(),
                'admin_notes' => $validated['admin_notes'] ?? $booking->admin_notes,
            ]);

            return $booking;
        });

        return response()->json([
            'message' => 'Booking berhasil disetujui.',
            'data' => $booking->fresh()->load(self::ADMIN_RELATIONS),
        ]);
    }

    /**
     * ADMIN: membatalkan booking pending/approved. Data tidak dihapus;
     * jadwal kembali tersedia.
     */
    public function cancel(Request $request, string $id)
    {
        $validated = $request->validate([
            'cancellation_reason' => ['nullable', 'string', 'max:1000'],
        ]);

        $booking = DB::transaction(function () use ($id, $validated, $request) {
            $booking = Booking::with('vehicleUsage')
                ->whereKey($id)
                ->lockForUpdate()
                ->firstOrFail();

            if (!in_array($booking->status, Booking::SCHEDULE_LOCKING_STATUSES, true)) {
                throw ValidationException::withMessages([
                    'status' => [
                        $this->statusMessage($booking->status, 'dibatalkan'),
                    ],
                ]);
            }

            if ($booking->vehicleUsage !== null) {
                throw ValidationException::withMessages([
                    'status' => [
                        'Kendaraan sudah tercatat digunakan. Selesaikan melalui pencatatan pengembalian.',
                    ],
                ]);
            }

            $booking->update([
                'status' => Booking::STATUS_CANCELLED,
                'cancelled_by' => $request->user()->id,
                'cancelled_at' => now(),
                'cancellation_reason' => $validated['cancellation_reason'] ?? null,
                'processed_by' => $request->user()->id,
            ]);

            return $booking;
        });

        return response()->json([
            'message' => 'Booking berhasil dibatalkan. Jadwal kendaraan kembali tersedia.',
            'data' => $booking->fresh()->load(self::ADMIN_RELATIONS),
        ]);
    }

    /**
     * PUBLIK (dengan token): unduh formulir Model C.
     */
    public function downloadPdf(string $id, string $token)
    {
        $booking = Booking::with(['borrower', 'vehicle'])
            ->where('id', $id)
            ->where('download_token', $token)
            ->firstOrFail();

        $pdf = Pdf::loadView('pdf.model-c', [
            'booking' => $booking,
        ])->setPaper('a4', 'portrait');

        return $pdf->download(
            'Model-C-' . $booking->booking_code . '.pdf'
        );
    }

    private function statusMessage(string $status, string $action): string
    {
        $labels = [
            'approved' => 'sudah disetujui',
            'cancelled' => 'sudah dibatalkan',
            'completed' => 'sudah selesai',
            'rejected' => 'sudah ditolak',
        ];

        $current = $labels[$status] ?? "berstatus {$status}";

        return "Booking {$current} sehingga tidak dapat {$action}.";
    }
}
