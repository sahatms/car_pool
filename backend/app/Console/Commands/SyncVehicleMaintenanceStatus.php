<?php

namespace App\Console\Commands;

use App\Models\Vehicle;
use App\Services\BookingAvailabilityService;
use Illuminate\Console\Command;

/**
 * Menonaktifkan kendaraan yang jadwal maintenance-nya sudah tiba.
 * Kendaraan tidak pernah diaktifkan otomatis oleh perintah ini.
 */
class SyncVehicleMaintenanceStatus extends Command
{
    protected $signature = 'app:sync-vehicle-maintenance-status';

    protected $description = 'Set kendaraan menjadi inactive bila maintenance terjadwalnya sudah dimulai';

    public function handle(BookingAvailabilityService $availability): int
    {
        $count = 0;

        Vehicle::where('status', Vehicle::STATUS_ACTIVE)
            ->each(function (Vehicle $vehicle) use ($availability, &$count) {
                if ($availability->isUnderMaintenanceNow($vehicle)) {
                    $vehicle->update(['status' => Vehicle::STATUS_INACTIVE]);
                    $count++;
                }
            });

        $this->info("{$count} kendaraan dinonaktifkan karena maintenance.");

        return self::SUCCESS;
    }
}
