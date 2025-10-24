<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\User;
use App\Models\Tenant;
use App\Models\Role;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Hash;
use Illuminate\Validation\Rules\Password;
use Illuminate\Support\Facades\Auth;
use Illuminate\Support\Facades\Validator;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Str;

class AuthController extends Controller
{
    public function register(Request $request)
    {

        // Support two flows:
        // 1) Institution registration without tenant context: create Tenant + User and assign institution-admin role
        // 2) Existing-tenant user registration with tenant context: create User within that tenant

        $tenantId = $request->attributes->get('tenant_id');

        // Base validation
        $validator = Validator::make($request->all(), [
            'name' => ['required', 'string', 'max:255'],
            'email' => ['required', 'string', 'email', 'max:255'],
            'password' => ['required', 'confirmed', Password::min(12)->mixedCase()->numbers()->symbols()],
            'organisation_name' => [$tenantId ? 'nullable' : 'required', 'string', 'max:255'],
        ]);

        if ($validator->fails()) {
            return response()->json(['errors' => $validator->errors()], 422);
        }

        // Flow 1: No tenant context -> register institution admin and create tenant
        if (!$tenantId) {
            // Ensure email is globally unique across users for institution admin registrations
            $emailExists = User::withoutGlobalScopes()->where('email', $request->email)->exists();
            if ($emailExists) {
                return response()->json(['message' => 'Email already taken'], 422);
            }

            try {
                $result = DB::transaction(function () use ($request) {
                    // Generate a unique subdomain from organisation name
                    $base = Str::slug($request->organisation_name);
                    if (!$base) { $base = 'org'; }
                    $slug = $base;
                    $i = 1;
                    while (Tenant::where('subdomain', $slug)->exists()) {
                        $slug = $base . '-' . (++$i);
                    }

                    // Create tenant
                    $tenant = Tenant::create([
                        'name' => $request->organisation_name,
                        'subdomain' => $slug,
                        'status' => 'active',
                    ]);

                    // Create user within new tenant
                    $user = User::create([
                        'tenant_id' => $tenant->id,
                        'name' => $request->name,
                        'email' => $request->email,
                        'password' => Hash::make($request->password),
                    ]);

                    // Ensure institution-admin role exists for this tenant and assign
                    $role = Role::firstOrCreate([
                        'tenant_id' => $tenant->id,
                        'slug' => 'institution-admin',
                    ], [
                        'name' => 'Institution Admin',
                        'description' => 'Institution administrator role for tenant ' . $tenant->name,
                    ]);
                    $user->roles()->syncWithoutDetaching([$role->id]);

                    $token = $user->createToken('auth_token')->plainTextToken;

                    return [
                        'tenant' => $tenant,
                        'user' => $user,
                        'token' => $token,
                    ];
                });

                return response()->json([
                    'message' => 'Registration successful',
                    'tenant' => $result['tenant'],
                    'user' => $result['user'],
                    'token' => $result['token'],
                ], 201);
            } catch (\Throwable $e) {
                return response()->json([
                    'message' => 'Registration failed',
                    'error' => config('app.debug') ? $e->getMessage() : null,
                ], 500);
            }
        }

        // Flow 2: Existing tenant context -> create user within tenant
        $existing = User::withoutGlobalScopes()
            ->where('tenant_id', $tenantId)
            ->where('email', $request->email)
            ->first();
        if ($existing) {
            return response()->json(['message' => 'Email already taken in this tenant'], 422);
        }

        $user = User::create([
            'tenant_id' => $tenantId,
            'name' => $request->name,
            'email' => $request->email,
            'password' => Hash::make($request->password),
        ]);

        $token = $user->createToken('auth_token')->plainTextToken;

        return response()->json([
            'user' => $user,
            'token' => $token,
        ], 201);
    }

    public function login(Request $request)
    {
        $tenantId = $request->attributes->get('tenant_id');

        $validator = Validator::make($request->all(), [
            'email' => ['required', 'string', 'email'],
            'password' => ['required', 'string'],
        ]);
        if ($validator->fails()) {
            return response()->json(['errors' => $validator->errors()], 422);
        }

        // Try finding user within provided tenant context
        $user = User::withoutGlobalScopes()
            ->where('email', $request->email)
            ->when($tenantId, fn ($q) => $q->where('tenant_id', $tenantId))
            ->first();

        // If no tenant context, allow super admin login (tenant_id null + role super-admin)
        if (!$user && !$tenantId) {
            $user = User::withoutGlobalScopes()
                ->whereNull('tenant_id')
                ->where('email', $request->email)
                ->first();
        }

        if (!$user) {
            return response()->json(['message' => 'Invalid credentials'], 401);
        }

        // If tenant context missing, permit login when email uniquely identifies a single user
        if (!$tenantId) {
            // If the current match isn't a global super-admin, resolve by unique email
            if (!$user || !$user->hasGlobalRole('super-admin')) {
                $matchingUsers = User::withoutGlobalScopes()
                    ->where('email', $request->email)
                    ->get();

                // Require tenant context if multiple users share the email across tenants
                if ($matchingUsers->count() !== 1) {
                    return response()->json(['message' => 'Tenant context required'], 400);
                }

                $user = $matchingUsers->first();

                // If user belongs to a tenant, ensure tenant is active
                if ($user->tenant_id) {
                    $tenant = Tenant::find($user->tenant_id);
                    if (!$tenant || $tenant->status !== 'active') {
                        return response()->json(['message' => 'Tenant inactive or suspended'], 403);
                    }
                }
            }
        } else {
            // With tenant context, ensure tenant is active
            $tenant = Tenant::find($tenantId);
            if (!$tenant || $tenant->status !== 'active') {
                return response()->json(['message' => 'Tenant inactive or suspended'], 403);
            }
            // Also ensure user belongs to that tenant when tenant context is present
            if ($user->tenant_id !== $tenantId) {
                return response()->json(['message' => 'Invalid credentials'], 401);
            }
        }

        if (!Hash::check($request->password, $user->password)) {
            return response()->json(['message' => 'Invalid credentials'], 401);
        }

        $token = $user->createToken('auth_token')->plainTextToken;

        // Include roles for client-side role-based routing
        $user->load(['roles' => function ($q) {
            $q->select('roles.id', 'roles.slug', 'roles.tenant_id');
        }]);

        return response()->json([
            'user' => $user,
            'token' => $token,
        ]);
    }

    public function logout(Request $request)
    {
        $user = $request->user();
        if ($user) {
            $user->currentAccessToken()->delete();
        }
        return response()->json(['message' => 'Logged out']);
    }

    public function me(Request $request)
    {
        $user = $request->user();
        if ($user) {
            $user->load(['roles' => function ($q) {
                $q->select('roles.id', 'roles.slug', 'roles.tenant_id');
            }]);
        }
        return response()->json(['user' => $user]);
    }
}