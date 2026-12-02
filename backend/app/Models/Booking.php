<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Builder;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\SoftDeletes;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\HasOne;

class Booking extends Model
{
    use SoftDeletes;

    protected $hidden = [
        'download_token',
    ];

    protected $fillable = [
        'booking_code',
        'borrower_id',
        'vehicle_id',
        'start_datetime',
        'end_datetime',
        'destination',
        'purpose',
        'status',
        'admin_notes',
        'document_printed_at',
        'processed_by',
        'passenger_count',
        'driver_name',
        'approved_by',
        'approved_at',
        'cancelled_by',
        'cancelled_at',
        'cancellation_reason',
    ];

    public const STATUS_PENDING = 'pending';
    public const STATUS_APPROVED = 'approved';
    public const STATUS_CANCELLED = 'cancelled';
    public const STATUS_COMPLETED = 'completed';

    /**
     * Status yang mengunci jadwal kendaraan.
     * Cancelled dan completed tidak mengunci jadwal.
     */
    public const SCHEDULE_LOCKING_STATUSES = [
        self::STATUS_PENDING,
        self::STATUS_APPROVED,
    ];

    protected function casts(): array
    {
        return [
            'start_datetime' => 'datetime',
            'end_datetime' => 'datetime',
            'document_printed_at' => 'datetime',
            'approved_at' => 'datetime',
            'cancelled_at' => 'datetime',
        ];
    }

    public function borrower(): BelongsTo
    {
        return $this->belongsTo(Borrower::class);
    }

    public function vehicle(): BelongsTo
    {
        return $this->belongsTo(Vehicle::class);
    }

    public function processedBy(): BelongsTo
    {
        return $this->belongsTo(User::class, 'processed_by');
    }

    public function approvedBy(): BelongsTo
    {
        return $this->belongsTo(User::class, 'approved_by');
    }

    public function cancelledBy(): BelongsTo
    {
        return $this->belongsTo(User::class, 'cancelled_by');
    }

    /**
     * Booking yang mengunci jadwal dan bertabrakan dengan rentang waktu.
     * Rumus interval: existing_start < requested_end AND existing_end > requested_start.
     */
    public function scopeOverlapping(
        Builder $query,
        int $vehicleId,
        $start,
        $end
    ): Builder {
        return $query->where('vehicle_id', $vehicleId)
            ->whereIn('status', self::SCHEDULE_LOCKING_STATUSES)
            ->where('start_datetime', '<', $end)
            ->where('end_datetime', '>', $start);
    }

    public function approval(): HasOne
    {
        return $this->hasOne(BookingApproval::class);
    }

    public function vehicleUsage(): HasOne
    {
        return $this->hasOne(VehicleUsage::class);
    }
}