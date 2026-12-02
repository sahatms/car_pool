<?php

/**
 * Uji double booking dengan request PARALEL ke server yang berjalan (MySQL).
 *
 * Cara pakai (Windows / PowerShell):
 *   $env:PHP_CLI_SERVER_WORKERS=8; php artisan serve
 *   php scripts/uji-double-booking.php <vehicle_id> "2026-12-10 08:00" "2026-12-10 10:00"
 *
 * Hasil yang benar: tepat 1 request berstatus 201, sisanya 422.
 * Booking uji yang tercipta bisa dibatalkan lewat menu Manajemen Booking.
 */

$baseUrl = getenv('CARPOOL_API') ?: 'http://127.0.0.1:8000/api';
[$script, $vehicleId, $start, $end] = array_pad($argv, 4, null);

if (!$vehicleId || !$start || !$end) {
    fwrite(STDERR, "Pemakaian: php scripts/uji-double-booking.php <vehicle_id> \"Y-m-d H:i\" \"Y-m-d H:i\" [jumlah]\n");
    exit(1);
}

$count = (int) ($argv[4] ?? 10);
$multi = curl_multi_init();
$handles = [];

for ($i = 1; $i <= $count; $i++) {
    $ch = curl_init("{$baseUrl}/bookings");
    curl_setopt_array($ch, [
        CURLOPT_POST => true,
        CURLOPT_RETURNTRANSFER => true,
        CURLOPT_HTTPHEADER => ['Accept: application/json', 'Content-Type: application/json'],
        CURLOPT_POSTFIELDS => json_encode([
            'full_name' => "Uji Paralel {$i}",
            'department' => 'Uji',
            'phone_number' => '0800',
            'vehicle_id' => (int) $vehicleId,
            'start_datetime' => $start,
            'end_datetime' => $end,
            'destination' => 'Uji',
            'purpose' => 'Uji double booking',
            'passenger_count' => 1,
            'driver_name' => 'Uji',
        ]),
    ]);
    curl_multi_add_handle($multi, $ch);
    $handles[$i] = $ch;
}

do {
    curl_multi_exec($multi, $running);
    curl_multi_select($multi);
} while ($running > 0);

$created = 0;

foreach ($handles as $i => $ch) {
    $status = curl_getinfo($ch, CURLINFO_HTTP_CODE);
    $created += $status === 201 ? 1 : 0;
    echo "Request #{$i}: HTTP {$status}\n";
    curl_multi_remove_handle($multi, $ch);
}

echo $created === 1
    ? "\nLULUS: hanya 1 booking tersimpan.\n"
    : "\nGAGAL: {$created} booking tersimpan untuk slot yang sama.\n";
