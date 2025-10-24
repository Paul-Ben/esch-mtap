import React from 'react';
import { Box, Typography, Button, Stack } from '@mui/material';
import { Link } from 'react-router-dom';

export default function InstitutionAdminDashboard() {
  return (
    <Box p={3}>
      <Typography variant="h4" gutterBottom>Institution Admin Dashboard</Typography>
      <Stack direction="row" spacing={2}>
        <Button variant="contained" color="primary" component={Link} to="/institution/users">
          Manage Users
        </Button>
        {/* Other admin actions here */}
      </Stack>
    </Box>
  );
}