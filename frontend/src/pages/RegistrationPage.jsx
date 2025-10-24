import React, { useState } from 'react'
import Paper from '@mui/material/Paper'
import Stack from '@mui/material/Stack'
import Typography from '@mui/material/Typography'
import TextField from '@mui/material/TextField'
import Button from '@mui/material/Button'
import Alert from '@mui/material/Alert'
import CircularProgress from '@mui/material/CircularProgress'
import { register } from '../services/auth'
import { useNavigate } from 'react-router-dom'

export default function RegistrationPage() {
  const [name, setName] = useState('')
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [passwordConfirmation, setPasswordConfirmation] = useState('')
  const [organisationName, setOrganisationName] = useState('')
  const [error, setError] = useState('')
  const [success, setSuccess] = useState('')
  const [loading, setLoading] = useState(false)
  const navigate = useNavigate()

  const validate = () => {
    const errs = []
    if (!name.trim()) errs.push('Name is required')
    if (!email.trim()) errs.push('Email is required')
    if (!organisationName.trim()) errs.push('Organisation name is required')
    if (!password) errs.push('Password is required')
    if (password.length < 12) errs.push('Password must be at least 12 characters')
    if (!(/[a-z]/.test(password) && /[A-Z]/.test(password) && /\d/.test(password) && /[^a-zA-Z0-9]/.test(password))) {
      errs.push('Password must include upper, lower, number and symbol')
    }
    if (password !== passwordConfirmation) errs.push('Passwords do not match')
    return errs
  }

  const onSubmit = async (e) => {
    e.preventDefault()
    setError('')
    setSuccess('')
    const errs = validate()
    if (errs.length) {
      setError(errs.join('. '))
      return
    }
    setLoading(true)
    try {
      await register({
        name,
        email,
        password,
        password_confirmation: passwordConfirmation,
        organisation_name: organisationName,
      })
      setSuccess('Registration successful! Redirecting to dashboard...')
      setTimeout(() => navigate('/admin/dashboard'), 1200)
    } catch (e) {
      const msg = e?.response?.data?.message || e?.response?.data?.errors ? Object.values(e.response.data.errors).flat().join(' ') : 'Registration failed'
      setError(msg)
    } finally {
      setLoading(false)
    }
  }

  return (
    <form onSubmit={onSubmit}>
      <Paper sx={{ maxWidth: 520, mx: 'auto', mt: 6, p: 3 }}>
        <Stack spacing={2}>
          <Typography variant="h5">Register Institution Admin</Typography>
          {error && <Alert severity="error">{error}</Alert>}
          {success && <Alert severity="success">{success}</Alert>}
          <TextField label="Name" value={name} onChange={e => setName(e.target.value)} required />
          <TextField label="Email" type="email" value={email} onChange={e => setEmail(e.target.value)} required />
          <TextField label="Organisation name" value={organisationName} onChange={e => setOrganisationName(e.target.value)} required />
          <TextField label="Password" type="password" value={password} onChange={e => setPassword(e.target.value)} required helperText="Min 12 chars, upper, lower, number and symbol" />
          <TextField label="Confirm password" type="password" value={passwordConfirmation} onChange={e => setPasswordConfirmation(e.target.value)} required />
          <Stack direction="row" spacing={2} alignItems="center">
            <Button type="submit" variant="contained" disabled={loading}>Register</Button>
            {loading && <CircularProgress size={24} />}
          </Stack>
        </Stack>
      </Paper>
    </form>
  )
}