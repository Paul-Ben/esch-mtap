<?php

namespace Database\Seeders;

use Illuminate\Database\Seeder;
use App\Models\Tenant;
use App\Models\User;
use App\Models\Role;

class SuperAdminSeeder extends Seeder
{
    /**
     * Run the database seeds.
     */
    public function run(): void
    {
        // Ensure the target tenant exists (subdomain: acme)
        $tenant = Tenant::firstOrCreate(
            ['subdomain' => 'acme'],
            [
                'name' => 'Acme',
                'logo_url' => null,
                'primary_color' => null,
                'secondary_color' => null,
                'status' => 'active',
            ]
        );

        // Ensure the global Super Admin role exists
        $superAdminRole = Role::firstOrCreate(
            ['tenant_id' => null, 'slug' => 'super-admin'],
            [
                'name' => 'Super Admin',
                'description' => 'System-wide administrator with full privileges',
            ]
        );

        // Create or update the tenantless Super Admin user
        $user = User::withoutGlobalScopes()->where('email', 'superadmin@acme.test')->first();
        if ($user) {
            $user->tenant_id = null;
            $user->name = 'Super Admin';
            // 'hashed' cast will hash this
            $user->password = 'Password123!';
            $user->save();
        } else {
            $user = User::withoutGlobalScopes()->create([
                'tenant_id' => null,
                'email' => 'superadmin@acme.test',
                'name' => 'Super Admin',
                'password' => 'Password123!',
            ]);
        }

        // Attach the global Super Admin role (tenant_id null)
        $user->roles()->syncWithoutDetaching([$superAdminRole->id]);
    }
}