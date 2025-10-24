<?php

use Illuminate\Support\Facades\Route;
use App\Http\Controllers\Api\AuthController;
use App\Http\Controllers\Api\Admin\TenantController;
use App\Http\Controllers\Api\Admin\UserRoleController;
use App\Http\Controllers\Api\Tenant\UserController as TenantUserController;
use App\Http\Controllers\Api\Tenant\RoleController as TenantRoleController;

Route::get('/health', fn () => response()->json(['status' => 'ok']));

Route::prefix('auth')->group(function () {
    Route::post('register', [AuthController::class, 'register']);
    Route::post('login', [AuthController::class, 'login']);
    Route::post('logout', [AuthController::class, 'logout'])->middleware('auth:sanctum');
    Route::get('me', [AuthController::class, 'me'])->middleware('auth:sanctum');
});

// Super Admin-only admin APIs
Route::middleware(['auth:sanctum', 'can:super-admin'])->prefix('admin')->group(function () {
    // Tenants
    Route::get('tenants', [TenantController::class, 'index']);
    Route::get('tenants/{tenant}', [TenantController::class, 'show']);
    Route::post('tenants', [TenantController::class, 'store']);
    Route::put('tenants/{tenant}', [TenantController::class, 'update']);
    Route::delete('tenants/{tenant}', [TenantController::class, 'destroy']);
    Route::post('tenants/{tenant}/suspend', [TenantController::class, 'suspend']);
    Route::post('tenants/{tenant}/reactivate', [TenantController::class, 'reactivate']);

    // User role assignment
    Route::post('users/{user}/roles', [UserRoleController::class, 'attach']);
    Route::delete('users/{user}/roles/{role}', [UserRoleController::class, 'detach']);
});

// Institution/Tenant Admin APIs
Route::middleware(['auth:sanctum', 'can:institution-admin'])->prefix('tenant')->group(function () {
    // Users CRUD with role assignment
    Route::get('users', [TenantUserController::class, 'index']);
    Route::get('users/{user}', [TenantUserController::class, 'show']);
    Route::post('users', [TenantUserController::class, 'store']);
    Route::put('users/{user}', [TenantUserController::class, 'update']);
    Route::delete('users/{user}', [TenantUserController::class, 'destroy']);

    // Roles listing (standard roles only)
    Route::get('roles', [TenantRoleController::class, 'index']);
});