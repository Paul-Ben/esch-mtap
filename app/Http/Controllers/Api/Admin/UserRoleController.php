<?php

namespace App\Http\Controllers\Api\Admin;

use App\Http\Controllers\Controller;
use App\Models\User;
use App\Models\Role;
use Illuminate\Http\Request;

class UserRoleController extends Controller
{
    // Attach a role to a user
    public function attach(Request $request, int $userId)
    {
        $user = User::findOrFail($userId);
        $roleId = (int) $request->input('role_id');
        $role = Role::findOrFail($roleId);

        // Enforce tenant compatibility: global role allowed, otherwise must match user's tenant
        if (!is_null($role->tenant_id) && $role->tenant_id !== $user->tenant_id) {
            return response()->json(['message' => 'Role tenant mismatch'], 422);
        }

        $user->roles()->syncWithoutDetaching([$role->id]);
        return response()->json([
            'user_id' => $user->id,
            'roles' => $user->roles()
                ->select('roles.id', 'roles.name', 'roles.slug', 'roles.tenant_id')
                ->get(),
        ]);
    }

    // Detach a role from a user
    public function detach(int $userId, int $roleId)
    {
        $user = User::findOrFail($userId);
        $role = Role::findOrFail($roleId);
        $user->roles()->detach($role->id);
        return response()->json([
            'user_id' => $user->id,
            'roles' => $user->roles()
                ->select('roles.id', 'roles.name', 'roles.slug', 'roles.tenant_id')
                ->get(),
        ]);
    }
}