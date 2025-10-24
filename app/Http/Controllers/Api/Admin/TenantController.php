<?php

namespace App\Http\Controllers\Api\Admin;

use App\Http\Controllers\Controller;
use App\Models\Tenant;
use App\Models\User;
use Illuminate\Http\Request;
use Illuminate\Validation\Rule;

class TenantController extends Controller
{
    public function index(Request $request)
    {
        $query = Tenant::query();

        if ($search = $request->query('q')) {
            $query->where(function ($q) use ($search) {
                $q->where('name', 'like', "%{$search}%")
                  ->orWhere('subdomain', 'like', "%{$search}%");
            });
        }

        if ($status = $request->query('status')) {
            $query->where('status', $status);
        }

        $tenants = $query->orderBy('name')->paginate(15);
        return response()->json($tenants);
    }

    public function show(int $tenantId)
    {
        $tenant = Tenant::findOrFail($tenantId);
        return response()->json($tenant->only([
            'id',
            'name',
            'subdomain',
            'logo_url',
            'primary_color',
            'secondary_color',
            'status',
        ]));
    }

    public function store(Request $request)
    {
        $validated = $request->validate([
            'name' => ['required', 'string', 'max:255'],
            'subdomain' => ['required', 'string', 'max:255', 'alpha_dash', 'unique:tenants,subdomain'],
            'logo_url' => ['nullable', 'url'],
            'primary_color' => ['nullable', 'string', 'max:32'],
            'secondary_color' => ['nullable', 'string', 'max:32'],
            'status' => ['nullable', Rule::in(['active', 'inactive', 'suspended'])],
        ]);

        $tenant = Tenant::create(array_merge([
            'status' => $validated['status'] ?? 'active',
        ], $validated));

        return response()->json($tenant, 201);
    }

    public function update(Request $request, int $tenantId)
    {
        $tenant = Tenant::findOrFail($tenantId);
        $validated = $request->validate([
            'name' => ['sometimes', 'required', 'string', 'max:255'],
            'subdomain' => ['sometimes', 'required', 'string', 'max:255', 'alpha_dash', Rule::unique('tenants', 'subdomain')->ignore($tenant->id)],
            'logo_url' => ['nullable', 'url'],
            'primary_color' => ['nullable', 'string', 'max:32'],
            'secondary_color' => ['nullable', 'string', 'max:32'],
            'status' => ['nullable', Rule::in(['active', 'inactive', 'suspended'])],
        ]);

        $tenant->update($validated);
        return response()->json($tenant);
    }

    public function destroy(int $tenantId)
    {
        $tenant = Tenant::findOrFail($tenantId);
        $tenant->delete();
        return response()->json(['message' => 'Tenant deleted']);
    }

    // Suspend a tenant and revoke tokens for all tenant users
    public function suspend(int $tenantId)
    {
        $tenant = Tenant::findOrFail($tenantId);
        $tenant->update(['status' => 'suspended']);

        // Cascade safeguard: revoke all Sanctum tokens for users in this tenant
        User::where('tenant_id', $tenant->id)->chunkById(100, function ($users) {
            foreach ($users as $user) {
                $user->tokens()->delete();
            }
        });

        return response()->json(['message' => 'Tenant suspended', 'tenant' => $tenant]);
    }

    // Reactivate a tenant
    public function reactivate(int $tenantId)
    {
        $tenant = Tenant::findOrFail($tenantId);
        $tenant->update(['status' => 'active']);
        return response()->json(['message' => 'Tenant reactivated', 'tenant' => $tenant]);
    }
}