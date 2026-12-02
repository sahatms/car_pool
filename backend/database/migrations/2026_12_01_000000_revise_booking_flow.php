<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Schema;

/**
 * Revisi alur booking:
 * - Status kendaraan hanya active / inactive (booked dihapus).
 * - Booking menyimpan jejak persetujuan dan pembatalan.
 * - Data lama berstatus "rejected" dipindahkan ke "cancelled".
 *   Nilai "rejected" tetap ada di enum agar migration aman di-rollback.
 */
return new class extends Migration
{
    public function up(): void
    {
        DB::table('vehicles')
            ->where('status', 'booked')
            ->update(['status' => 'active']);

        if (DB::getDriverName() === 'mysql') {
            DB::statement("
                ALTER TABLE vehicles
                MODIFY status ENUM('active', 'inactive')
                NOT NULL DEFAULT 'active'
            ");
        }

        Schema::table('bookings', function (Blueprint $table) {
            $table->foreignId('approved_by')
                ->nullable()
                ->after('processed_by')
                ->constrained('users')
                ->nullOnDelete();

            $table->timestamp('approved_at')->nullable()->after('approved_by');

            $table->foreignId('cancelled_by')
                ->nullable()
                ->after('approved_at')
                ->constrained('users')
                ->nullOnDelete();

            $table->timestamp('cancelled_at')->nullable()->after('cancelled_by');
            $table->text('cancellation_reason')->nullable()->after('cancelled_at');

            $table->index(
                ['vehicle_id', 'status', 'start_datetime', 'end_datetime'],
                'bookings_schedule_lookup_index'
            );
        });

        DB::table('bookings')
            ->where('status', 'rejected')
            ->update([
                'status' => 'cancelled',
                'cancelled_by' => DB::raw('processed_by'),
                'cancelled_at' => DB::raw('updated_at'),
                'cancellation_reason' => DB::raw('admin_notes'),
            ]);
    }

    public function down(): void
    {
        Schema::table('bookings', function (Blueprint $table) {
            $table->dropIndex('bookings_schedule_lookup_index');
            $table->dropConstrainedForeignId('approved_by');
            $table->dropColumn('approved_at');
            $table->dropConstrainedForeignId('cancelled_by');
            $table->dropColumn(['cancelled_at', 'cancellation_reason']);
        });

        if (DB::getDriverName() === 'mysql') {
            DB::statement("
                ALTER TABLE vehicles
                MODIFY status ENUM('active', 'booked', 'inactive')
                NOT NULL DEFAULT 'active'
            ");
        }
    }
};
