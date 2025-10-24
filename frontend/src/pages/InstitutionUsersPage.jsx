import React, { useEffect, useMemo, useState } from 'react'
import AdminLayout from '../components/AdminLayout'
import Paper from '@mui/material/Paper'
import Stack from '@mui/material/Stack'
import Typography from '@mui/material/Typography'
import TextField from '@mui/material/TextField'
import Button from '@mui/material/Button'
import Table from '@mui/material/Table'
import TableHead from '@mui/material/TableHead'
import TableRow from '@mui/material/TableRow'
import TableCell from '@mui/material/TableCell'
import TableBody from '@mui/material/TableBody'
import TableContainer from '@mui/material/TableContainer'
import CircularProgress from '@mui/material/CircularProgress'
import AddIcon from '@mui/icons-material/Add'
import EditIcon from '@mui/icons-material/Edit'
import DeleteIcon from '@mui/icons-material/Delete'
import Select from '@mui/material/Select'
import MenuItem from '@mui/material/MenuItem'
import FormControl from '@mui/material/FormControl'
import InputLabel from '@mui/material/InputLabel'
import Pagination from '@mui/material/Pagination'
import Dialog from '@mui/material/Dialog'
import DialogTitle from '@mui/material/DialogTitle'
import DialogContent from '@mui/material/DialogContent'
import DialogActions from '@mui/material/DialogActions'
import Checkbox from '@mui/material/Checkbox'
import ListItemText from '@mui/material/ListItemText'
import OutlinedInput from '@mui/material/OutlinedInput'
import api from '../services/api'

function UserFormDialog({ open, onClose, onSubmit, rolesOptions, initial }) {
  const [form, setForm] = useState({ name: '', email: '', password: '', roles: [] })
  const [error, setError] = useState(null)
  const isEdit = !!initial

  useEffect(() => {
    if (initial) {
      setForm({
        name: initial.name || '',
        email: initial.email || '',
        password: '',
        roles: (initial.roles || []).map(r => r.slug),
      })
    } else {
      setForm({ name: '', email: '', password: '', roles: [] })
    }
  }, [initial])

  const handleChange = (field) => (e) => {
    setForm(prev => ({ ...prev, [field]: e.target.value }))
  }

  const handleSubmit = async () => {
    setError(null)
    try {
      await onSubmit(form)
      onClose(true)
    } catch (err) {
      setError(err.response?.data?.message || 'Operation failed')
    }
  }

  return (
    <Dialog open={open} onClose={() => onClose(false)} maxWidth="sm" fullWidth>
      <DialogTitle>{isEdit ? 'Edit User' : 'Create User'}</DialogTitle>
      <DialogContent>
        <Stack spacing={2} sx={{ mt: 1 }}>
          {error && <Typography color="error">{error}</Typography>}
          <TextField label="Name" value={form.name} onChange={handleChange('name')} fullWidth />
          <TextField label="Email" type="email" value={form.email} onChange={handleChange('email')} fullWidth />
          <TextField label="Password" type="password" value={form.password} onChange={handleChange('password')} fullWidth helperText={isEdit ? 'Leave blank to keep current password' : ''} />
          <FormControl fullWidth>
            <InputLabel id="roles-label">Roles</InputLabel>
            <Select
              labelId="roles-label"
              multiple
              value={form.roles}
              onChange={(e) => setForm(prev => ({ ...prev, roles: e.target.value }))}
              input={<OutlinedInput label="Roles" />}
              renderValue={(selected) => selected.join(', ')}
            >
              {rolesOptions.map((role) => (
                <MenuItem key={role.slug} value={role.slug}>
                  <Checkbox checked={form.roles.indexOf(role.slug) > -1} />
                  <ListItemText primary={role.name} />
                </MenuItem>
              ))}
            </Select>
          </FormControl>
        </Stack>
      </DialogContent>
      <DialogActions>
        <Button onClick={() => onClose(false)}>Cancel</Button>
        <Button variant="contained" onClick={handleSubmit}>{isEdit ? 'Save' : 'Create'}</Button>
      </DialogActions>
    </Dialog>
  )
}

export default function InstitutionUsersPage() {
  const [users, setUsers] = useState(null)
  const [roles, setRoles] = useState([])
  const [query, setQuery] = useState('')
  const [roleFilter, setRoleFilter] = useState('')
  const [page, setPage] = useState(1)
  const [totalPages, setTotalPages] = useState(1)
  const [loading, setLoading] = useState(false)
  const [actionLoading, setActionLoading] = useState(false)
  const [error, setError] = useState(null)
  const [dialogOpen, setDialogOpen] = useState(false)
  const [editUser, setEditUser] = useState(null)

  const perPage = 10

  const fetchRoles = async () => {
    const { data } = await api.get('/tenant/roles')
    setRoles(data)
  }

  const fetchUsers = async () => {
    setLoading(true)
    setError(null)
    try {
      const { data } = await api.get('/tenant/users', {
        params: { q: query || undefined, role: roleFilter || undefined, page, per_page: perPage },
      })
      setUsers(data.data || data)
      setTotalPages(data.last_page || 1)
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to load users')
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => { fetchRoles() }, [])
  useEffect(() => { fetchUsers() }, [query, roleFilter, page])

  const rolesOptions = useMemo(() => roles.map(r => ({ slug: r.slug, name: r.name })), [roles])

  const handleCreate = () => {
    setEditUser(null)
    setDialogOpen(true)
  }

  const handleEdit = (user) => {
    setEditUser(user)
    setDialogOpen(true)
  }

  const handleDelete = async (user) => {
    if (!confirm(`Delete user "${user.name}"? This cannot be undone.`)) return
    setActionLoading(true)
    try {
      await api.delete(`/tenant/users/${user.id}`)
      await fetchUsers()
    } catch (err) {
      alert(err.response?.data?.message || 'Failed to delete user')
    } finally {
      setActionLoading(false)
    }
  }

  const submitForm = async (form) => {
    setActionLoading(true)
    try {
      if (editUser) {
        await api.put(`/tenant/users/${editUser.id}`, {
          name: form.name,
          email: form.email,
          password: form.password || undefined,
          roles: form.roles,
        })
      } else {
        await api.post('/tenant/users', {
          name: form.name,
          email: form.email,
          password: form.password,
          roles: form.roles,
        })
      }
      await fetchUsers()
    } finally {
      setActionLoading(false)
    }
  }

  return (
    <AdminLayout>
      <Paper sx={{ p: 3 }}>
        <Stack direction={{ xs: 'column', sm: 'row' }} spacing={2} alignItems="center" justifyContent="space-between">
          <Typography variant="h5">Users</Typography>
          <Stack direction={{ xs: 'column', sm: 'row' }} spacing={2} alignItems="center">
            <TextField placeholder="Search by name or email" value={query} onChange={e => { setQuery(e.target.value); setPage(1) }} size="small" />
            <FormControl size="small" sx={{ minWidth: 200 }}>
              <InputLabel id="role-filter-label">Filter by role</InputLabel>
              <Select labelId="role-filter-label" label="Filter by role" value={roleFilter} onChange={(e) => { setRoleFilter(e.target.value); setPage(1) }}>
                <MenuItem value=""><em>All</em></MenuItem>
                {rolesOptions.map(r => (
                  <MenuItem key={r.slug} value={r.slug}>{r.name}</MenuItem>
                ))}
              </Select>
            </FormControl>
            <Button variant="contained" startIcon={<AddIcon />} onClick={handleCreate}>Create</Button>
          </Stack>
        </Stack>
      </Paper>

      <TableContainer component={Paper} sx={{ mt: 2 }}>
        {loading ? (
          <Stack alignItems="center" sx={{ p: 4 }}>
            <CircularProgress />
          </Stack>
        ) : error ? (
          <Stack alignItems="center" sx={{ p: 4 }}>
            <Typography color="error">{error}</Typography>
          </Stack>
        ) : (
          <Table>
            <TableHead>
              <TableRow>
                <TableCell>Name</TableCell>
                <TableCell>Email</TableCell>
                <TableCell>Roles</TableCell>
                <TableCell align="right">Actions</TableCell>
              </TableRow>
            </TableHead>
            <TableBody>
              {(users || []).map(u => (
                <TableRow key={u.id} hover>
                  <TableCell>{u.name}</TableCell>
                  <TableCell>{u.email}</TableCell>
                  <TableCell>{(u.roles || []).map(r => r.name).join(', ')}</TableCell>
                  <TableCell align="right">
                    <Stack direction="row" spacing={1} justifyContent="flex-end">
                      <Button size="small" startIcon={<EditIcon />} onClick={() => handleEdit(u)}>Edit</Button>
                      <Button size="small" color="error" startIcon={<DeleteIcon />} onClick={() => handleDelete(u)} disabled={actionLoading}>Delete</Button>
                    </Stack>
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        )}
      </TableContainer>

      <Stack alignItems="center" sx={{ mt: 2 }}>
        <Pagination count={totalPages} page={page} onChange={(e, p) => setPage(p)} />
      </Stack>

      <UserFormDialog
        open={dialogOpen}
        onClose={(success) => { setDialogOpen(false); if (success) setEditUser(null) }}
        onSubmit={submitForm}
        rolesOptions={rolesOptions}
        initial={editUser}
      />
    </AdminLayout>
  )
}