<?php

namespace App\Http\Controllers\Api\Tenant;

use App\Http\Controllers\Controller;
use App\Models\Role;
use Illuminate\Http\Request;

class RoleController extends Controller
{
    // List tenant roles restricted to standard allowed slugs, auto-create missing
    public function index(Request $request)
    {
        $tenant = app()->bound('currentTenant') ? app('currentTenant') : null;
        if (!$tenant) { return response()->json(['message' => 'Tenant context required'], 400); }

        $allowed = [
            'institution-admin' => 'Institution Admin',
            'teacher' => 'Teacher',
            'student' => 'Student',
            'parent' => 'Parent',
            'accountant' => 'Accountant',
            'hr-manager' => 'HR Manager',
            'auditor' => 'Auditor',
            'it-admin' => 'IT Admin',
        ];

        // Ensure roles exist
        foreach ($allowed as $slug => $name) {
            Role::firstOrCreate([
                'tenant_id' => $tenant->id,
                'slug' => $slug,
            ], [
                'name' => $name,
            ]);
        }

        $roles = Role::where('tenant_id', $tenant->id)
            ->whereIn('slug', array_keys($allowed))
            ->select('id', 'name', 'slug', 'tenant_id')
            ->orderBy('name')
            ->get();

        return response()->json($roles);
    }
}