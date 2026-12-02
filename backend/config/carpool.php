<?php

/*
|--------------------------------------------------------------------------
| Konfigurasi operasional Car Pool
|--------------------------------------------------------------------------
|
| Jam operasional peminjaman kendaraan per hari (ISO-8601: 1 = Senin,
| 7 = Minggu). Hari yang tidak tercantum dianggap tidak beroperasi
| sehingga tidak dapat dipilih sebagai waktu mulai/selesai booking.
|
| Zona waktu mengikuti config('app.timezone') (Asia/Makassar / WITA).
|
*/

return [

    'operating_hours' => [
        1 => ['open' => '07:30', 'close' => '16:00'], // Senin
        2 => ['open' => '07:30', 'close' => '16:00'], // Selasa
        3 => ['open' => '07:30', 'close' => '16:00'], // Rabu
        4 => ['open' => '07:30', 'close' => '16:00'], // Kamis
        5 => ['open' => '07:00', 'close' => '15:30'], // Jumat
    ],

    // Batas rentang tanggal untuk endpoint kalender ketersediaan (hari).
    'availability_max_range_days' => 62,

];
