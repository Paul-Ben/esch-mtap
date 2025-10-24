<?php

namespace Tests\Feature;

use App\Models\Tenant;
use App\Models\Role;
use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Tests\TestCase;
use Laravel\Sanctum\Sanctum;

class TenantApiTest extends TestCase
{
    use RefreshDatabase;

    private function createSuperAdminUser(): User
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

    public function test_requires_authentication(): void
    {
        $response = $this->getJson('/api/admin/tenants');
        $response->assertStatus(401);
    }

    public function test_forbidden_for_non_super_admin(): void
    {
        $tenant = Tenant::factory()->create();
        $user = User::factory()->create(['tenant_id' => $tenant->id]);
        Sanctum::actingAs($user);

        $response = $this->getJson('/api/admin/tenants');
        $response->assertStatus(403);
    }

    public function test_super_admin_can_crud_tenants(): void
    {
        $user = $this->createSuperAdminUser();
        Sanctum::actingAs($user);

        // Create
        $create = $this->postJson('/api/admin/tenants', [
            'name' => 'Acme School',
            'subdomain' => 'acme',
            'primary_color' => '#123456',
        ]);
        $create->assertStatus(201);
        $this->assertSame('Acme School', $create->json('name'));
        $tenantId = $create->json('id');
        $this->assertNotNull($tenantId);

        // Show
        $show = $this->getJson("/api/admin/tenants/{$tenantId}");
        $show->assertOk();
        $this->assertSame('Acme School', $show->json('name'));

        // Update
        $update = $this->putJson("/api/admin/tenants/{$tenantId}", [
            'name' => 'Acme Academy',
            'status' => 'inactive',
        ]);
        $update->assertOk()->assertJsonFragment(['name' => 'Acme Academy', 'status' => 'inactive']);

        // Index
        $index = $this->getJson('/api/admin/tenants');
        $index->assertOk()->assertJsonFragment(['name' => 'Acme Academy']);

        // Delete
        $delete = $this->deleteJson("/api/admin/tenants/{$tenantId}");
        $delete->assertOk();
        $this->assertDatabaseMissing('tenants', ['id' => $tenantId]);
    }
}