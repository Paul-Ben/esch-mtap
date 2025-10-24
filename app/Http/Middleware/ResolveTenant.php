<?php

namespace App\Http\Middleware;

use App\Models\Tenant;
use Closure;
use Illuminate\Http\Request;
use Symfony\Component\HttpFoundation\Response;

class ResolveTenant
{
    /**
     * Handle an incoming request.
     *
     * @param  \Closure(\Illuminate\Http\Request): (\Symfony\Component\HttpFoundation\Response)  $next
     */
    public function handle(Request $request, Closure $next): Response
    {
        $tenant = null;

        // Prefer explicit header
        $tenantId = $request->header('X-Tenant-ID');
        if ($tenantId) {
            $tenant = Tenant::query()->where('id', $tenantId)->first();
        }

        // Fallback to subdomain
        if (!$tenant) {
            $host = $request->getHost();
            $parts = explode('.', $host);
            if (count($parts) > 2) {
                $subdomain = $parts[0];
                if ($subdomain !== 'www') {
                    $tenant = Tenant::query()->where('subdomain', $subdomain)->first();
                }
            }
        }

        // Bind tenant to container and request attributes
        if ($tenant) {
            app()->instance('currentTenant', $tenant);
            $request->attributes->set('tenant_id', $tenant->id);
        }

        return $next($request);
    }
}
