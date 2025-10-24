<?php

namespace Tests\Feature;

use App\Models\Tenant;
use App\Models\Role;
use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Tests\TestCase;
use Laravel\Sanctum\Sanctum;

class AdminRoleTenantActionsTest extends TestCase
{
    use RefreshDatabase;

    private function superAdmin(): User
    {
        $tenant = Tenant::factory()->create();
        $user = User::factory()->create(['tenant_id' => $tenant->id]);
        $role = Role::create([
            'tenant_id' => null,
            'name' => 'Super Admin',
            'slug' => 'super-admin',
            'description' => 'Global super admin',
        ]);
        $user->roles()->attach($role->id);
        return $user;
    }

    public function test_super_admin_can_attach_and_detach_role(): void
    {
        $admin = $this->superAdmin();
        Sanctum::actingAs($admin);

        $tenant = Tenant::factory()->create(['name' => 'Alpha']);
        $user = User::factory()->create(['tenant_id' => $tenant->id]);
        $teacherRole = Role::create([
            'tenant_id' => $tenant->id,
            'name' => 'Teacher',
            'slug' => 'teacher',
        ]);

        // Attach
        $attach = $this->postJson("/api/admin/users/{$user->id}/roles", ['role_id' => $teacherRole->id]);
        $attach->assertOk()->assertJsonFragment(['slug' => 'teacher']);

        // Detach
        $detach = $this->deleteJson("/api/admin/users/{$user->id}/roles/{$teacherRole->id}");
        $detach->assertOk();
        $this->assertFalse($user->roles()->where('roles.id', $teacherRole->id)->exists());
    }

    public function test_mismatch_tenant_role_assignment_is_rejected(): void
    {
        $admin = $this->superAdmin();
        Sanctum::actingAs($admin);

        $tenantA = Tenant::factory()->create(['name' => 'A']);
        $tenantB = Tenant::factory()->create(['name' => 'B']);
        $userA = User::factory()->create(['tenant_id' => $tenantA->id]);
        $roleB = Role::create([
            'tenant_id' => $tenantB->id,
            'name' => 'Teacher',
            'slug' => 'teacher',
        ]);

        $resp = $this->postJson("/api/admin/users/{$userA->id}/roles", ['role_id' => $roleB->id]);
        $resp->assertStatus(422);
    }

    public function test_suspend_tenant_revokes_tokens(): void
    {
        $admin = $this->superAdmin();
        Sanctum::actingAs($admin);

        $tenant = Tenant::factory()->create(['name' => 'Bravo']);
        $user = User::factory()->create(['tenant_id' => $tenant->id]);
        // Create token
        $token = $user->createToken('auth')->plainTextToken;
        $this->assertNotEmpty($token);

        $suspend = $this->postJson("/api/admin/tenants/{$tenant->id}/suspend");
        $suspend->assertOk()->assertJsonFragment(['status' => 'suspended']);
        $this->assertEquals('suspended', $suspend->json('tenant.status'));

        // tokens revoked
        $this->assertEquals(0, $user->tokens()->count());
    }

    public function test_suspended_tenant_cannot_login(): void
    {
        $admin = $this->superAdmin();
        Sanctum::actingAs($admin);

        $tenant = Tenant::factory()->create(['name' => 'Charlie']);
        $user = User::factory()->create([
            'tenant_id' => $tenant->id,
            'email' => 'user@charlie.test',
            'password' => bcrypt('P@ssw0rd123!'),
        ]);

        // Suspend first
        $this->postJson("/api/admin/tenants/{$tenant->id}/suspend")->assertOk();

        // Try login with tenant context header
        $resp = $this->postJson('/api/auth/login', [
            'email' => 'user@charlie.test',
            'password' => 'P@ssw0rd123!',
        ], [
            'X-Tenant-ID' => (string) $tenant->id,
        ]);
        $resp->assertStatus(403);
    }

    public function test_reactivate_tenant_allows_login_again(): void
    {
        $admin = $this->superAdmin();
        Sanctum::actingAs($admin);

        $tenant = Tenant::factory()->create(['name' => 'Delta']);
        $user = User::factory()->create([
            'tenant_id' => $tenant->id,
            'email' => 'user@delta.test',
            'password' => bcrypt('P@ssw0rd123!'),
        ]);

        // Suspend first
        $this->postJson("/api/admin/tenants/{$tenant->id}/suspend")->assertOk();
        // Reactivate
        $this->postJson("/api/admin/tenants/{$tenant->id}/reactivate")->assertOk();

        // Login should succeed
        $resp = $this->postJson('/api/auth/login', [
            'email' => 'user@delta.test',
            'password' => 'P@ssw0rd123!',
        ], [
            'X-Tenant-ID' => (string) $tenant->id,
        ]);
        $resp->assertOk();
        $this->assertNotEmpty($resp->json('token'));
    }
}