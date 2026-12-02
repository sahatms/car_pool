<!DOCTYPE html>
<html lang="id">
<head>
    <meta charset="UTF-8">
    <title>Laporan Rekap Peminjaman Kendaraan</title>
    <style>
        @page { size: A4 landscape; margin: 12mm 12mm 14mm; }
        * { box-sizing: border-box; }
        body { font-family: "DejaVu Sans", sans-serif; font-size: 9px; color: #1f2937; margin: 0; }

        .kop { width: 100%; border-collapse: collapse; border-bottom: 2px solid #1e3a8a; margin-bottom: 10px; }
        .kop td { padding: 0 0 6px; vertical-align: bottom; }
        .kop .org { font-size: 13px; font-weight: bold; color: #1e3a8a; }
        .kop .sub { font-size: 8px; color: #4b5563; margin-top: 2px; }
        .kop .doc { text-align: right; font-size: 8px; color: #4b5563; }

        h1 { font-size: 15px; margin: 0 0 2px; color: #111827; letter-spacing: .3px; }
        .subtitle { font-size: 9px; color: #4b5563; margin-bottom: 10px; }

        .meta { width: 100%; border-collapse: collapse; margin-bottom: 10px; }
        .meta td { padding: 2px 0; }
        .meta .label { width: 90px; color: #6b7280; }

        .cards { width: 100%; border-collapse: separate; border-spacing: 6px 0; margin: 0 -6px 12px; }
        .card { border: 1px solid #e5e7eb; border-radius: 4px; padding: 7px 9px; background: #f9fafb; }
        .card .num { font-size: 17px; font-weight: bold; color: #111827; }
        .card .cap { font-size: 8px; color: #4b5563; margin-top: 1px; }
        .card.total { background: #1e3a8a; border-color: #1e3a8a; }
        .card.total .num, .card.total .cap { color: #ffffff; }
        .bar { height: 3px; border-radius: 2px; margin-bottom: 5px; }

        h2 { font-size: 10.5px; color: #1e3a8a; margin: 12px 0 5px; padding-bottom: 3px; border-bottom: 1px solid #dbeafe; }

        table.data { width: 100%; border-collapse: collapse; }
        table.data th { background: #1e3a8a; color: #fff; font-weight: bold; text-align: left; padding: 5px 6px; font-size: 8.5px; }
        table.data td { padding: 5px 6px; border-bottom: 1px solid #e5e7eb; vertical-align: top; }
        table.data tr:nth-child(even) td { background: #f8fafc; }
        table.data .num { text-align: right; white-space: nowrap; }
        table.data .nowrap { white-space: nowrap; }
        table.data tfoot td { font-weight: bold; background: #eff6ff; border-top: 1px solid #93c5fd; }
        .muted { color: #6b7280; }

        .badge { display: inline-block; padding: 1px 6px; border-radius: 8px; font-size: 7.5px; font-weight: bold; white-space: nowrap; }
        .st-pending { background: #fef3c7; color: #92400e; }
        .st-approved { background: #dbeafe; color: #1e40af; }
        .st-completed { background: #dcfce7; color: #166534; }
        .st-cancelled { background: #f3f4f6; color: #4b5563; }

        .empty { padding: 18px; text-align: center; color: #6b7280; border: 1px dashed #d1d5db; border-radius: 4px; }

        .sign { width: 100%; border-collapse: collapse; margin-top: 18px; page-break-inside: avoid; }
        .sign td { width: 33%; text-align: center; vertical-align: top; }
        .sign .space { height: 48px; }

        .footer { position: fixed; bottom: -8mm; left: 0; right: 0; font-size: 7.5px; color: #9ca3af; }
        .footer .right { float: right; }
    </style>
</head>
<body>
    @php
        $fmtDate = fn ($date) => $date->copy()->locale('id')->translatedFormat('d F Y');
        $fmtDateTime = fn ($date) => $date->copy()->locale('id')->translatedFormat('d M Y, H:i');
        $statusColors = [
            'pending' => '#f59e0b',
            'approved' => '#2563eb',
            'completed' => '#16a34a',
            'cancelled' => '#9ca3af',
        ];
    @endphp

    <div class="footer">
        Dicetak oleh {{ $printedBy }} pada {{ $fmtDateTime($printedAt) }} WITA · Sistem Car Pool
        <span class="right">Laporan Rekap Peminjaman Kendaraan</span>
    </div>

    <table class="kop">
        <tr>
            <td>
                <div class="org">PERUMDA AIR MINUM TIRTA HITA BULELENG</div>
                <div class="sub">Jl. Melati No. 10, Singaraja 81113 – Bali · Telp. (0362) 22107</div>
            </td>
            <td class="doc">Sistem Peminjaman Kendaraan<br>Car Pool</td>
        </tr>
    </table>

    <h1>LAPORAN REKAP PEMINJAMAN KENDARAAN</h1>
    <div class="subtitle">Periode {{ $fmtDate($periodStart) }} s.d. {{ $fmtDate($periodEnd) }}</div>

    <table class="meta">
        <tr>
            <td class="label">Kendaraan</td><td>: {{ $vehicleName }}</td>
            <td class="label">Status</td><td>: {{ $statusFilter }}</td>
        </tr>
    </table>

    {{-- 1. Ringkasan --}}
    <table class="cards">
        <tr>
            <td class="card total">
                <div class="bar" style="background: #93c5fd;"></div>
                <div class="num">{{ $rows->count() }}</div>
                <div class="cap">Total booking</div>
            </td>
            @foreach ($statusSummary as $item)
                <td class="card">
                    <div class="bar" style="background: {{ $statusColors[$item['status']] }};"></div>
                    <div class="num">{{ $item['count'] }}</div>
                    <div class="cap">{{ $item['label'] }}</div>
                </td>
            @endforeach
            <td class="card">
                <div class="bar" style="background: #0ea5e9;"></div>
                <div class="num">{{ number_format($totalDistance, 0, ',', '.') }}</div>
                <div class="cap">Total jarak tempuh (km)</div>
            </td>
        </tr>
    </table>

    {{-- 2. Rekap per kendaraan --}}
    <h2>Rekap per Kendaraan</h2>
    @if ($vehicleSummary->isEmpty())
        <div class="empty">Tidak ada pemakaian kendaraan pada periode ini.</div>
    @else
        <table class="data">
            <thead>
                <tr>
                    <th style="width: 30px;">No</th>
                    <th>Kendaraan</th>
                    <th class="num">Jumlah booking</th>
                    <th class="num">Selesai</th>
                    <th class="num">Total jam terjadwal</th>
                    <th class="num">Jarak tempuh (km)</th>
                </tr>
            </thead>
            <tbody>
                @foreach ($vehicleSummary as $index => $item)
                    <tr>
                        <td>{{ $index + 1 }}</td>
                        <td>{{ $item['vehicle'] }}</td>
                        <td class="num">{{ $item['bookings'] }}</td>
                        <td class="num">{{ $item['completed'] }}</td>
                        <td class="num">{{ number_format($item['hours'], 1, ',', '.') }}</td>
                        <td class="num">{{ number_format($item['distance'], 0, ',', '.') }}</td>
                    </tr>
                @endforeach
            </tbody>
            <tfoot>
                <tr>
                    <td colspan="2">Total</td>
                    <td class="num">{{ $vehicleSummary->sum('bookings') }}</td>
                    <td class="num">{{ $vehicleSummary->sum('completed') }}</td>
                    <td class="num">{{ number_format($vehicleSummary->sum('hours'), 1, ',', '.') }}</td>
                    <td class="num">{{ number_format($vehicleSummary->sum('distance'), 0, ',', '.') }}</td>
                </tr>
            </tfoot>
        </table>
        <div class="muted" style="margin-top: 3px; font-size: 7.5px;">
            Booking yang dibatalkan tidak dihitung dalam rekap pemakaian. Jarak tempuh dihitung dari odometer akhir dikurangi odometer awal.
        </div>
    @endif

    {{-- 3. Rincian booking --}}
    <h2>Rincian Booking</h2>
    @if ($rows->isEmpty())
        <div class="empty">Tidak ada booking pada periode dan filter yang dipilih.</div>
    @else
        <table class="data">
            <thead>
                <tr>
                    <th style="width: 24px;">No</th>
                    <th>Kode booking</th>
                    <th>Jadwal</th>
                    <th>Kendaraan</th>
                    <th>Pemohon</th>
                    <th>Bagian</th>
                    <th>Tujuan</th>
                    <th>Status</th>
                    <th class="num">Km</th>
                </tr>
            </thead>
            <tbody>
                @foreach ($rows as $index => $row)
                    <tr>
                        <td>{{ $index + 1 }}</td>
                        <td class="nowrap">{{ $row['code'] }}</td>
                        <td class="nowrap">
                            {{ $fmtDateTime($row['start']) }}<br>
                            <span class="muted">s.d. {{ $fmtDateTime($row['end']) }}</span>
                        </td>
                        <td>{{ $row['vehicle'] }}</td>
                        <td>{{ $row['borrower'] }}</td>
                        <td>{{ $row['department'] }}</td>
                        <td>{{ $row['destination'] }}</td>
                        <td><span class="badge st-{{ $row['status'] }}">{{ $row['status_label'] }}</span></td>
                        <td class="num">{{ $row['distance'] !== null ? number_format($row['distance'], 0, ',', '.') : '–' }}</td>
                    </tr>
                @endforeach
            </tbody>
        </table>
    @endif

    <table class="sign">
        <tr>
            <td></td>
            <td></td>
            <td>
                Singaraja, {{ $fmtDate($printedAt) }}<br>
                Mengetahui,
                <div class="space"></div>
                (______________________________)
            </td>
        </tr>
    </table>
</body>
</html>
