import React, { useEffect, useMemo, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import AdminLayout from '../components/AdminLayout'
import Paper from '@mui/material/Paper'
import Stack from '@mui/material/Stack'
import Typography from '@mui/material/Typography'
import TextField from '@mui/material/TextField'
import Button from '@mui/material/Button'
import Table from '@mui/material/Table'
import TableBody from '@mui/material/TableBody'
import TableCell from '@mui/material/TableCell'
import TableContainer from '@mui/material/TableContainer'
import TableHead from '@mui/material/TableHead'
import TableRow from '@mui/material/TableRow'
import Chip from '@mui/material/Chip'
import IconButton from '@mui/material/IconButton'
import CircularProgress from '@mui/material/CircularProgress'
import Tooltip from '@mui/material/Tooltip'
import DeleteIcon from '@mui/icons-material/Delete'
import PauseCircleIcon from '@mui/icons-material/PauseCircle'
import PlayCircleIcon from '@mui/icons-material/PlayCircleFilled'
import EditIcon from '@mui/icons-material/Edit'
import AddIcon from '@mui/icons-material/Add'
import api from '../services/api'
import TenantFormDialog from '../components/TenantFormDialog'

export default function TenantsAdminPage() {
  const [tenants, setTenants] = useState(null)
  const [query, setQuery] = useState('')
  const [loadingAction, setLoadingAction] = useState(false)
  const [openCreate, setOpenCreate] = useState(false)
  const [editTenant, setEditTenant] = useState(null)
  const navigate = useNavigate()

  const fetchTenants = async () => {
    const res = await api.get('/admin/tenants')
    setTenants(res.data.data || res.data)
  }

  useEffect(() => {
    fetchTenants().catch(() => setTenants([]))
  }, [])

  const filtered = useMemo(() => {
    if (!tenants) return []
    const q = query.toLowerCase()
    return tenants.filter(t =>
      (t.name || '').toLowerCase().includes(q) ||
      (t.subdomain || '').toLowerCase().includes(q)
    )
  }, [tenants, query])

  const handleSuspend = async (tenant) => {
    setLoadingAction(true)
    try {
      await api.post(`/admin/tenants/${tenant.id}/suspend`)
      await fetchTenants()
    } finally {
      setLoadingAction(false)
    }
  }

  const handleReactivate = async (tenant) => {
    setLoadingAction(true)
    try {
      await api.post(`/admin/tenants/${tenant.id}/reactivate`)
      await fetchTenants()
    } finally {
      setLoadingAction(false)
    }
  }

  const handleDelete = async (tenant) => {
    if (!confirm(`Delete tenant "${tenant.name}"? This cannot be undone.`)) return
    setLoadingAction(true)
    try {
      await api.delete(`/admin/tenants/${tenant.id}`)
      await fetchTenants()
    } finally {
      setLoadingAction(false)
    }
  }

  return (
    <AdminLayout>
      <Paper sx={{ p: 3 }}>
        <Stack direction={{ xs: 'column', sm: 'row' }} spacing={2} alignItems="center" justifyContent="space-between">
          <Typography variant="h5">Tenants</Typography>
          <Stack direction="row" spacing={2}>
            <TextField placeholder="Search by name or subdomain" value={query} onChange={e => setQuery(e.target.value)} size="small" />
            <Button variant="contained" startIcon={<AddIcon />} onClick={() => setOpenCreate(true)}>Create</Button>
          </Stack>
        </Stack>
      </Paper>

      <TableContainer component={Paper} sx={{ mt: 2 }}>
        {!tenants ? (
          <Stack alignItems="center" sx={{ p: 4 }}>
            <CircularProgress />
          </Stack>
        ) : (
          <Table>
            <TableHead>
              <TableRow>
                <TableCell>Name</TableCell>
                <TableCell>Subdomain</TableCell>
                <TableCell>Status</TableCell>
                <TableCell align="right">Actions</TableCell>
              </TableRow>
            </TableHead>
            <TableBody>
              {filtered.map(t => (
                <TableRow key={t.id} hover onClick={() => navigate(`/admin/tenants/${t.id}`)} style={{ cursor: 'pointer' }}>
                  <TableCell>{t.name}</TableCell>
                  <TableCell>{t.subdomain}</TableCell>
                  <TableCell>
                    <Chip label={t.status} color={t.status === 'active' ? 'success' : 'warning'} size="small" />
                  </TableCell>
                  <TableCell align="right">
                    <Tooltip title="Edit">
                      <IconButton onClick={() => setEditTenant(t)}>
                        <EditIcon />
                      </IconButton>
                    </Tooltip>
                    {t.status === 'active' ? (
                      <Tooltip title="Suspend">
                        <span>
                          <IconButton onClick={() => handleSuspend(t)} disabled={loadingAction}>
                            <PauseCircleIcon />
                          </IconButton>
                        </span>
                      </Tooltip>
                    ) : (
                      <Tooltip title="Reactivate">
                        <span>
                          <IconButton onClick={() => handleReactivate(t)} disabled={loadingAction}>
                            <PlayCircleIcon />
                          </IconButton>
                        </span>
                      </Tooltip>
                    )}
                    <Tooltip title="Delete">
                      <span>
                        <IconButton color="error" onClick={() => handleDelete(t)} disabled={loadingAction}>
                          <DeleteIcon />
                        </IconButton>
                      </span>
                    </Tooltip>
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        )}
      </TableContainer>

      <TenantFormDialog open={openCreate} onClose={() => setOpenCreate(false)} onCreated={fetchTenants} />
      <TenantFormDialog open={!!editTenant} initial={editTenant} onClose={() => setEditTenant(null)} onCreated={fetchTenants} />
    </AdminLayout>
  )
}