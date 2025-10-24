<?php

namespace App\Http\Controllers\Api\Tenant;

use App\Http\Controllers\Controller;
use App\Models\User;
use App\Models\Role;
use Illuminate\Http\Request;
use Illuminate\Validation\Rule;
use Illuminate\Support\Facades\Hash;
use Illuminate\Support\Facades\DB;

class UserController extends Controller
{
    // List users within tenant with search/filter/pagination
    public function index(Request $request)
    {
        $query = User::query()->with(['roles' => function ($q) {
            $q->select('roles.id', 'roles.name', 'roles.slug', 'roles.tenant_id');
        }]);

        if ($search = $request->query('q')) {
            $query->where(function ($q) use ($search) {
                $q->where('name', 'like', "%{$search}%")
                  ->orWhere('email', 'like', "%{$search}%");
            });
        }

        if ($role = $request->query('role')) {
            $query->whereHas('roles', function ($q) use ($role) {
                $q->where('slug', $role);
            });
        }

        $users = $query->orderBy('name')->paginate((int)($request->query('per_page', 15)));
        return response()->json($users);
    }

    // Show user
    public function show(int $userId)
    {
        $user = User::with(['roles' => function ($q) {
            $q->select('roles.id', 'roles.name', 'roles.slug', 'roles.tenant_id');
        }])->findOrFail($userId);
        return response()->json($user->only(['id', 'name', 'email']) + [
            'roles' => $user->roles,
        ]);
    }

    // Create user with role assignment
    public function store(Request $request)
    {
        $tenant = app()->bound('currentTenant') ? app('currentTenant') : null;
        if (!$tenant) {
            return response()->json(['message' => 'Tenant context required'], 400);
        }

        $validated = $request->validate([
            'name' => ['required', 'string', 'max:255'],
            'email' => ['required', 'string', 'email', 'max:255', Rule::unique('users', 'email')->where(fn($q) => $q->where('tenant_id', $tenant->id))],
            'password' => ['required', 'string', 'min:12'],
            'roles' => ['array'], // array of role slugs or IDs
            'roles.*' => ['string'],
        ]);

        $user = DB::transaction(function () use ($validated, $tenant) {
            $user = User::create([
                'tenant_id' => $tenant->id,
                'name' => $validated['name'],
                'email' => $validated['email'],
                'password' => Hash::make($validated['password']),
            ]);

            // Assign roles if provided
            if (!empty($validated['roles'])) {
                $roleIds = $this->resolveRoleIds($tenant->id, $validated['roles']);
                $user->roles()->syncWithoutDetaching($roleIds);
            }

            return $user;
        });

        $user->load(['roles' => function ($q) {
            $q->select('roles.id', 'roles.name', 'roles.slug', 'roles.tenant_id');
        }]);

        return response()->json($user, 201);
    }

    // Update user and roles
    public function update(Request $request, int $userId)
    {
        $tenant = app()->bound('currentTenant') ? app('currentTenant') : null;
        if (!$tenant) { return response()->json(['message' => 'Tenant context required'], 400); }

        $user = User::findOrFail($userId);

        $validated = $request->validate([
            'name' => ['sometimes', 'required', 'string', 'max:255'],
            'email' => ['sometimes', 'required', 'string', 'email', 'max:255', Rule::unique('users', 'email')->where(fn($q) => $q->where('tenant_id', $tenant->id))->ignore($user->id)],
            'password' => ['nullable', 'string', 'min:12'],
            'roles' => ['array'],
            'roles.*' => ['string'],
        ]);

        $user->update(array_filter([
            'name' => $validated['name'] ?? null,
            'email' => $validated['email'] ?? null,
            'password' => isset($validated['password']) && $validated['password'] !== null ? Hash::make($validated['password']) : null,
        ], fn($v) => $v !== null));

        if (array_key_exists('roles', $validated)) {
            $roleIds = $this->resolveRoleIds($tenant->id, $validated['roles']);
            $user->roles()->sync($roleIds);
        }

        $user->load(['roles' => function ($q) {
            $q->select('roles.id', 'roles.name', 'roles.slug', 'roles.tenant_id');
        }]);
        return response()->json($user);
    }

    // Delete user
    public function destroy(int $userId)
    {
        $user = User::findOrFail($userId);
        $user->delete();
        return response()->json(['message' => 'User deleted']);
    }

    // Helper: resolve role IDs from slugs/ids within tenant scope and enforce allowed slugs
    private function resolveRoleIds(int $tenantId, array $roles): array
    {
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

        $roleIds = [];
        foreach ($roles as $item) {
            // Normalize to slug
            $slug = is_numeric($item) ? null : strtolower(trim($item));
            if ($slug) {
                if (!array_key_exists($slug, $allowed)) {
                    abort(422, 'Invalid role slug: '.$slug);
                }
                $role = Role::firstOrCreate([
                    'tenant_id' => $tenantId,
                    'slug' => $slug,
                ], [
                    'name' => $allowed[$slug],
                ]);
                $roleIds[] = $role->id;
            } else {
                // If numeric ID was provided, verify it belongs to the tenant and allowed
                $role = Role::where('id', (int)$item)->where('tenant_id', $tenantId)->first();
                if (!$role) { abort(422, 'Invalid role id: '.$item); }
                if (!array_key_exists($role->slug, $allowed)) { abort(422, 'Role not allowed: '.$role->slug); }
                $roleIds[] = $role->id;
            }
        }
        return $roleIds;
    }
}