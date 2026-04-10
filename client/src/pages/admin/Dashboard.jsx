import React, { useState, useEffect } from 'react';
import {
  Container,
  Grid,
  Paper,
  Typography,
  Box,
  CircularProgress,
} from '@mui/material';
import {
  People as PeopleIcon,
  DirectionsCar as CarIcon,
  Build as BuildIcon,
  Receipt as ReceiptIcon,
} from '@mui/icons-material';
import Layout from '../../components/Layout';
import api from '../../config/api';

function StatCard({ title, value, icon, color }) {
  return (
    <Paper
      sx={{
        p: 3,
        display: 'flex',
        flexDirection: 'column',
        height: 140,
        position: 'relative',
        overflow: 'hidden',
      }}
    >
      <Box
        sx={{
          position: 'absolute',
          top: 0,
          right: 0,
          opacity: 0.1,
          transform: 'translate(20px, -20px)',
        }}
      >
        {icon}
      </Box>
      <Typography color="text.secondary" gutterBottom>
        {title}
      </Typography>
      <Typography variant="h4" component="div" sx={{ color }}>
        {value}
      </Typography>
    </Paper>
  );
}

function AdminDashboard() {
  const [stats, setStats] = useState({
    totalCustomers: 0,
    totalVehicles: 0,
    totalServices: 0,
    totalRevenue: 0,
  });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  useEffect(() => {
    fetchDashboardStats();
  }, []);

  const fetchDashboardStats = async () => {
    try {
      const token = localStorage.getItem('adminToken');
      if (!token) {
        setError('No authentication token found');
        return;
      }

      const response = await api.get('/admin/dashboard', {
        headers: { Authorization: `Bearer ${token}` }
      });
      setStats(response.data);
    } catch (error) {
      console.error('Error fetching dashboard stats:', error);
      setError(error.response?.data?.message || 'Error fetching dashboard statistics');
    } finally {
      setLoading(false);
    }
  };

  if (loading) {
    return (
      <Layout isAdmin>
        <Box display="flex" justifyContent="center" alignItems="center" minHeight="60vh">
          <CircularProgress />
        </Box>
      </Layout>
    );
  }

  if (error) {
    return (
      <Layout isAdmin>
        <Container maxWidth="lg" sx={{ mt: 4, mb: 4 }}>
          <Typography color="error" variant="h6">
            {error}
          </Typography>
        </Container>
      </Layout>
    );
  }

  return (
    <Layout isAdmin>
      <Container maxWidth="lg" sx={{ mt: 4, mb: 4 }}>
        <Typography variant="h4" component="h1" gutterBottom>
          Admin Dashboard
        </Typography>

        <Grid container spacing={3}>
          <Grid item xs={12} sm={6} md={3}>
            <StatCard
              title="Total Customers"
              value={stats.totalCustomers}
              icon={<PeopleIcon sx={{ fontSize: 60 }} />}
              color="#1976d2"
            />
          </Grid>
          <Grid item xs={12} sm={6} md={3}>
            <StatCard
              title="Total Vehicles"
              value={stats.totalVehicles}
              icon={<CarIcon sx={{ fontSize: 60 }} />}
              color="#2e7d32"
            />
          </Grid>
          <Grid item xs={12} sm={6} md={3}>
            <StatCard
              title="Total Services"
              value={stats.totalServices}
              icon={<BuildIcon sx={{ fontSize: 60 }} />}
              color="#ed6c02"
            />
          </Grid>
          <Grid item xs={12} sm={6} md={3}>
            <StatCard
              title="Total Revenue"
              value={`₹${stats.totalRevenue.toLocaleString()}`}
              icon={<ReceiptIcon sx={{ fontSize: 60 }} />}
              color="#9c27b0"
            />
          </Grid>
        </Grid>
      </Container>
    </Layout>
  );
}

export default AdminDashboard;
