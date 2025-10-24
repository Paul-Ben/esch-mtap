<?php

namespace App\Providers;

use Illuminate\Support\ServiceProvider;
use Illuminate\Support\Facades\Gate;
use App\Models\User;

class AppServiceProvider extends ServiceProvider
{
    /**
     * Register any application services.
     */
    public function register(): void
    {
        //
    }

    /**
     * Bootstrap any application services.
     */
    public function boot(): void
    {
        // Gate to restrict Super Admin-only actions (global role: super-admin)
        Gate::define('super-admin', function (User $user) {
            return $user->hasGlobalRole('super-admin');
        });

        // Gate for Institution Admin within current tenant
        Gate::define('institution-admin', function (User $user) {
            $tenant = app()->bound('currentTenant') ? app('currentTenant') : null;
            if (!$tenant) { return false; }
            return $user->roles()
                ->where('slug', 'institution-admin')
                ->where('tenant_id', $tenant->id)
                ->exists();
        });
    }
}
