import React, { useEffect, useState } from 'react'
import Dialog from '@mui/material/Dialog'
import DialogTitle from '@mui/material/DialogTitle'
import DialogContent from '@mui/material/DialogContent'
import DialogActions from '@mui/material/DialogActions'
import TextField from '@mui/material/TextField'
import Button from '@mui/material/Button'
import Stack from '@mui/material/Stack'
import Alert from '@mui/material/Alert'
import api from '../services/api'

export default function TenantFormDialog({ open, onClose, onCreated, initial = null }) {
  const isEdit = !!initial
  const [name, setName] = useState('')
  const [subdomain, setSubdomain] = useState('')
  const [error, setError] = useState('')
  const [saving, setSaving] = useState(false)

  useEffect(() => {
    if (open) {
      setError('')
      setSaving(false)
      setName(initial?.name || '')
      setSubdomain(initial?.subdomain || '')
    }
  }, [open, initial])

  const handleSave = async () => {
    setSaving(true)
    setError('')
    try {
      const payload = { name, subdomain }
      if (isEdit) {
        await api.put(`/admin/tenants/${initial.id}`, payload)
      } else {
        await api.post('/admin/tenants', payload)
      }
      onClose?.()
      onCreated?.()
    } catch (e) {
      const msg = e?.response?.data?.message || 'Failed to save tenant'
      setError(msg)
    } finally {
      setSaving(false)
    }
  }

  return (
    <Dialog open={open} onClose={onClose} fullWidth maxWidth="sm">
      <DialogTitle>{isEdit ? 'Edit Tenant' : 'Create Tenant'}</DialogTitle>
      <DialogContent>
        <Stack spacing={2} sx={{ mt: 1 }}>
          {error && <Alert severity="error">{error}</Alert>}
          <TextField label="Name" value={name} onChange={e => setName(e.target.value)} fullWidth />
          <TextField label="Subdomain" value={subdomain} onChange={e => setSubdomain(e.target.value)} fullWidth />
        </Stack>
      </DialogContent>
      <DialogActions>
        <Button onClick={onClose}>Cancel</Button>
        <Button variant="contained" onClick={handleSave} disabled={saving}>
          {saving ? 'Saving...' : isEdit ? 'Update' : 'Create'}
        </Button>
      </DialogActions>
    </Dialog>
  )
}