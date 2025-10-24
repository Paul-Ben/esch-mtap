import React, { useEffect, useMemo, useState } from 'react'
import Grid from '@mui/material/Grid'
import Paper from '@mui/material/Paper'
import Typography from '@mui/material/Typography'
import CircularProgress from '@mui/material/CircularProgress'
import Stack from '@mui/material/Stack'
import Button from '@mui/material/Button'
import BusinessIcon from '@mui/icons-material/Business'
import PauseCircleIcon from '@mui/icons-material/PauseCircle'
import CheckCircleIcon from '@mui/icons-material/CheckCircle'
import AddIcon from '@mui/icons-material/Add'
import AdminLayout from '../components/AdminLayout'
import api from '../services/api'
import TenantFormDialog from '../components/TenantFormDialog'

export default function SuperAdminDashboard() {
  const [tenants, setTenants] = useState(null)
  const [openCreate, setOpenCreate] = useState(false)

  useEffect(() => {
    let mounted = true
    api.get('/admin/tenants')
      .then(res => {
        if (mounted) setTenants(res.data.data || res.data)
      })
      .catch(() => {
        if (mounted) setTenants([])
      })
    return () => { mounted = false }
  }, [])

  const stats = useMemo(() => {
    const total = tenants ? tenants.length : 0
    const active = tenants ? tenants.filter(t => t.status === 'active').length : 0
    const suspended = tenants ? tenants.filter(t => t.status === 'suspended').length : 0
    return { total, active, suspended }
  }, [tenants])

  return (
    <AdminLayout>
      <Grid container spacing={3}>
        <Grid item xs={12} sm={4}>
          <Paper sx={{ p: 3 }}>
            <Stack direction="row" alignItems="center" spacing={2}>
              <BusinessIcon color="primary" />
              <div>
                <Typography variant="h6">Total Tenants</Typography>
                <Typography variant="h4">{tenants ? stats.total : <CircularProgress size={24} />}</Typography>
              </div>
            </Stack>
          </Paper>
        </Grid>
        <Grid item xs={12} sm={4}>
          <Paper sx={{ p: 3 }}>
            <Stack direction="row" alignItems="center" spacing={2}>
              <CheckCircleIcon color="success" />
              <div>
                <Typography variant="h6">Active</Typography>
                <Typography variant="h4">{tenants ? stats.active : <CircularProgress size={24} />}</Typography>
              </div>
            </Stack>
          </Paper>
        </Grid>
        <Grid item xs={12} sm={4}>
          <Paper sx={{ p: 3 }}>
            <Stack direction="row" alignItems="center" spacing={2}>
              <PauseCircleIcon color="warning" />
              <div>
                <Typography variant="h6">Suspended</Typography>
                <Typography variant="h4">{tenants ? stats.suspended : <CircularProgress size={24} />}</Typography>
              </div>
            </Stack>
          </Paper>
        </Grid>

        <Grid item xs={12}>
          <Paper sx={{ p: 3 }}>
            <Stack direction="row" spacing={2}>
              <Button variant="contained" startIcon={<AddIcon />} onClick={() => setOpenCreate(true)}>
                Create Tenant
              </Button>
            </Stack>
          </Paper>
        </Grid>
      </Grid>

      <TenantFormDialog open={openCreate} onClose={() => setOpenCreate(false)} onCreated={() => {
        api.get('/admin/tenants').then(res => setTenants(res.data.data || res.data))
      }} />
    </AdminLayout>
  )
}