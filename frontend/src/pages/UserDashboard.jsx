import React from 'react'
import AdminLayout from '../components/AdminLayout'
import Paper from '@mui/material/Paper'
import Stack from '@mui/material/Stack'
import Typography from '@mui/material/Typography'

export default function UserDashboard() {
  return (
    <AdminLayout>
      <Paper sx={{ p: 3 }}>
        <Stack spacing={2}>
          <Typography variant="h5">User Dashboard</Typography>
          <Typography variant="body1">
            Welcome! This dashboard will be tailored to your role.
          </Typography>
        </Stack>
      </Paper>
    </AdminLayout>
  )
}