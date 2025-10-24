<?php

namespace App\Scopes;

use Illuminate\Database\Eloquent\Scope;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Builder;

class TenantScope implements Scope
{
    public function apply(Builder $builder, Model $model): void
    {
        $tenant = app()->bound('currentTenant') ? app('currentTenant') : null;
        if ($tenant && $model->getTable() !== 'tenants') {
            $builder->where($model->getTable().'.tenant_id', $tenant->id);
        }
    }
}