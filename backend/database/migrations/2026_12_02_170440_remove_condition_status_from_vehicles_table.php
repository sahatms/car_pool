<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        if (Schema::hasColumn('vehicles', 'condition_status')) {
            Schema::table('vehicles', function (Blueprint $table) {
                $table->dropColumn('condition_status');
            });
        }
    }

    public function down(): void
    {
        if (! Schema::hasColumn('vehicles', 'condition_status')) {
            Schema::table('vehicles', function (Blueprint $table) {
                $table->enum('condition_status', [
                    'baik',
                    'rusak_ringan',
                    'rusak_berat',
                ])->default('baik')->after('status');
            });
        }
    }
};
