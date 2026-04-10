import React, { useState, useEffect } from 'react';
import {
  Container,
  Typography,
  Paper,
  Table,
  TableBody,
  TableCell,
  TableContainer,
  TableHead,
  TableRow,
  CircularProgress,
  Box,
  Alert,
} from '@mui/material';
import Layout from '../../components/Layout';
import api from '../../config/api';

function PendingServices() {
  const [pendingServices, setPendingServices] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  useEffect(() => {
    fetchPendingServices();
  }, []);

  const fetchPendingServices = async () => {
    try {
      const token = localStorage.getItem('adminToken');
      if (!token) {
        setError('No authentication token found');
        return;
      }

      const response = await api.get('/admin/pending-services', {
        headers: { Authorization: `Bearer ${token}` }
      });
      setPendingServices(response.data);
    } catch (error) {
      console.error('Error fetching pending services:', error);
      setError(error.response?.data?.message || 'Error fetching pending services');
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
          <Alert severity="error">{error}</Alert>
        </Container>
      </Layout>
    );
  }

  return (
    <Layout isAdmin>
      <Container maxWidth="lg" sx={{ mt: 4, mb: 4 }}>
        <Typography variant="h4" gutterBottom>
          Pending Services
        </Typography>
        
        {pendingServices.length === 0 ? (
          <Alert severity="info">No pending services found.</Alert>
        ) : (
          <TableContainer component={Paper}>
            <Table>
              <TableHead>
                <TableRow>
                  <TableCell>Service ID</TableCell>
                  <TableCell>Vehicle Details</TableCell>
                  <TableCell>Customer Name</TableCell>
                  <TableCell>Service Type</TableCell>
                  <TableCell>Description</TableCell>
                  <TableCell>Service Date</TableCell>
                  <TableCell>Status</TableCell>
                </TableRow>
              </TableHead>
              <TableBody>
                {pendingServices.map((service) => (
                  <TableRow key={service.serviceID}>
                    <TableCell>{service.serviceID}</TableCell>
                    <TableCell>
                      {service.vehicle.make} {service.vehicle.model} ({service.vehicle.year})
                      <br />
                      <Typography variant="caption" color="textSecondary">
                        VIN: {service.vehicle.vin}
                      </Typography>
                    </TableCell>
                    <TableCell>
                      {service.customer.firstName} {service.customer.lastName}
                    </TableCell>
                    <TableCell>{service.serviceType}</TableCell>
                    <TableCell>{service.description}</TableCell>
                    <TableCell>{new Date(service.serviceDate).toLocaleDateString()}</TableCell>
                    <TableCell>
                      <Typography
                        component="span"
                        sx={{
                          color: 'warning.main',
                          fontWeight: 'bold',
                        }}
                      >
                        Pending
                      </Typography>
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </TableContainer>
        )}
      </Container>
    </Layout>
  );
}

export default PendingServices;
