<?php

use Illuminate\Foundation\Inspiring;
use Illuminate\Support\Facades\Artisan;
use Illuminate\Support\Facades\Schedule;

Artisan::command('inspire', function () {
    $this->comment(Inspiring::quote());
})->purpose('Display an inspiring quote')->hourly();

Schedule::command('app:check-vehicle-tax-reminders')
    ->dailyAt('08:00')
    ->timezone('Asia/Makassar');

Schedule::command('app:sync-vehicle-maintenance-status')
    ->dailyAt('00:05')
    ->timezone('Asia/Makassar');
