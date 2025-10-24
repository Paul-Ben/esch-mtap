import React, { useEffect, useState } from 'react'
import { useNavigate, useParams } from 'react-router-dom'
import AdminLayout from '../components/AdminLayout'
import Paper from '@mui/material/Paper'
import Stack from '@mui/material/Stack'
import Typography from '@mui/material/Typography'
import Chip from '@mui/material/Chip'
import Button from '@mui/material/Button'
import CircularProgress from '@mui/material/CircularProgress'
import ArrowBackIcon from '@mui/icons-material/ArrowBack'
import PauseCircleIcon from '@mui/icons-material/PauseCircle'
import PlayCircleIcon from '@mui/icons-material/PlayCircleFilled'
import DeleteIcon from '@mui/icons-material/Delete'
import EditIcon from '@mui/icons-material/Edit'
import api from '../services/api'
import TenantFormDialog from '../components/TenantFormDialog'

export default function TenantDetailsPage() {
  const { id } = useParams()
  const navigate = useNavigate()
  const [tenant, setTenant] = useState(null)
  const [error, setError] = useState('')
  const [loadingAction, setLoadingAction] = useState(false)
  const [editOpen, setEditOpen] = useState(false)

  const fetchTenant = async () => {
    try {
      const res = await api.get(`/admin/tenants/${id}`)
      setTenant(res.data.data || res.data)
      setError('')
    } catch (e) {
      setError(e?.response?.data?.message || 'Failed to load tenant')
    }
  }

  useEffect(() => {
    fetchTenant()
  }, [id])

  const handleSuspend = async () => {
    setLoadingAction(true)
    try {
      await api.post(`/admin/tenants/${id}/suspend`)
      await fetchTenant()
    } finally {
      setLoadingAction(false)
    }
  }

  const handleReactivate = async () => {
    setLoadingAction(true)
    try {
      await api.post(`/admin/tenants/${id}/reactivate`)
      await fetchTenant()
    } finally {
      setLoadingAction(false)
    }
  }

  const handleDelete = async () => {
    if (!confirm('Delete this tenant? This cannot be undone.')) return
    setLoadingAction(true)
    try {
      await api.delete(`/admin/tenants/${id}`)
      navigate('/admin/tenants')
    } finally {
      setLoadingAction(false)
    }
  }

  return (
    <AdminLayout>
      <Stack spacing={2}>
        <Button startIcon={<ArrowBackIcon />} onClick={() => navigate('/admin/tenants')}>Back</Button>
        <Paper sx={{ p: 3 }}>
          {!tenant ? (
            <Stack alignItems="center"><CircularProgress /></Stack>
          ) : (
            <Stack spacing={2}>
              <Typography variant="h5">{tenant.name}</Typography>
              <Typography variant="body1">Subdomain: {tenant.subdomain}</Typography>
              <Stack direction="row" spacing={1} alignItems="center">
                <Typography>Status:</Typography>
                <Chip label={tenant.status} color={tenant.status === 'active' ? 'success' : 'warning'} />
              </Stack>
              {error && <Typography color="error">{error}</Typography>}
              <Stack direction={{ xs: 'column', sm: 'row' }} spacing={2}>
                <Button variant="outlined" startIcon={<EditIcon />} onClick={() => setEditOpen(true)}>Edit</Button>
                {tenant.status === 'active' ? (
                  <Button variant="outlined" startIcon={<PauseCircleIcon />} onClick={handleSuspend} disabled={loadingAction}>Suspend</Button>
                ) : (
                  <Button variant="outlined" startIcon={<PlayCircleIcon />} onClick={handleReactivate} disabled={loadingAction}>Reactivate</Button>
                )}
                <Button variant="contained" color="error" startIcon={<DeleteIcon />} onClick={handleDelete} disabled={loadingAction}>Delete</Button>
              </Stack>
            </Stack>
          )}
        </Paper>
      </Stack>

      <TenantFormDialog open={editOpen} initial={tenant || undefined} onClose={() => setEditOpen(false)} onCreated={fetchTenant} />
    </AdminLayout>
  )
}