<?php

namespace Database\Seeders;

use Illuminate\Database\Console\Seeds\WithoutModelEvents;
use Illuminate\Database\Seeder;
use App\Models\Tenant;
use App\Models\Role;
use Illuminate\Support\Str;

class RbacSeeder extends Seeder
{
    /**
     * Run the database seeds.
     */
    public function run(): void
    {
        // Global Super Admin role (no tenant)
        Role::firstOrCreate([
            'tenant_id' => null,
            'slug' => 'super-admin',
        ], [
            'name' => 'Super Admin',
            'description' => 'System-wide administrator with full privileges',
        ]);

        $roles = [
            'institution-admin' => 'Institution Admin',
            'teacher' => 'Teacher',
            'student' => 'Student',
            'parent' => 'Parent',
            'accountant' => 'Accountant',
            'hr-manager' => 'HR Manager',
            'auditor' => 'Auditor',
            'it-admin' => 'IT Admin',
        ];

        // Create tenant-scoped roles for each tenant
        Tenant::all()->each(function (Tenant $tenant) use ($roles) {
            foreach ($roles as $slug => $name) {
                Role::firstOrCreate([
                    'tenant_id' => $tenant->id,
                    'slug' => $slug,
                ], [
                    'name' => $name,
                    'description' => $name . ' role for tenant ' . $tenant->name,
                ]);
            }
        });
    }
}
