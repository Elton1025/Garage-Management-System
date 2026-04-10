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
  Button,
} from '@mui/material';
import Layout from '../../components/Layout';
import api from '../../config/api';
import { useNavigate } from 'react-router-dom';

function VehicleManagement() {
  const [vehicles, setVehicles] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const navigate = useNavigate();

  useEffect(() => {
    fetchVehicles();
  }, []);

  const fetchVehicles = async () => {
    try {
      setLoading(true);
      setError(null);
      const token = localStorage.getItem('adminToken');
      
      if (!token) {
        navigate('/admin/login');
        return;
      }

      // Endpoint to fetch all vehicles for admin
      const response = await api.get('/admin/vehicles', {
        headers: { 
          'Authorization': `Bearer ${token}`,
          'Content-Type': 'application/json'
        }
      });

      console.log('Vehicles data:', response.data);
      setVehicles(response.data);
    } catch (error) {
      console.error('Error details:', error.response || error);
      if (error.response?.status === 401) {
        navigate('/admin/login');
      } else {
        setError(error.response?.data?.message || 'Error fetching vehicles');
      }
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
          <Alert 
            severity="error" 
            action={
              <Button color="inherit" size="small" onClick={fetchVehicles}>
                Retry
              </Button>
            }
          >
            {error}
          </Alert>
        </Container>
      </Layout>
    );
  }

  return (
    <Layout isAdmin>
      <Container maxWidth="lg" sx={{ mt: 4, mb: 4 }}>
        <Typography variant="h4" gutterBottom>
          Vehicle Management
        </Typography>
        
        {vehicles.length === 0 ? (
          <Alert severity="info">No vehicles found in the database.</Alert>
        ) : (
          <TableContainer component={Paper}>
            <Table>
              <TableHead>
                <TableRow>
                  <TableCell>Vehicle ID</TableCell>
                  <TableCell>Vehicle Details</TableCell>
                  <TableCell>Customer Information</TableCell>
                  <TableCell>VIN</TableCell>
                  <TableCell>License Plate</TableCell>
                  <TableCell>Last Service</TableCell>
                </TableRow>
              </TableHead>
              <TableBody>
                {vehicles.map((vehicle) => (
                  <TableRow key={vehicle.vehicleID}>
                    <TableCell>{vehicle.vehicleID}</TableCell>
                    <TableCell>
                      <Typography variant="body1">
                        {vehicle.make} {vehicle.model}
                      </Typography>
                      <Typography variant="body2" color="textSecondary">
                        Year: {vehicle.year}
                      </Typography>
                    </TableCell>
                    <TableCell>
                      {vehicle.firstName && vehicle.lastName ? (
                        <>
                          <Typography variant="body1">
                            {vehicle.firstName} {vehicle.lastName}
                          </Typography>
                          <Typography variant="body2" color="textSecondary">
                            {vehicle.email}
                          </Typography>
                          <Typography variant="body2" color="textSecondary">
                            {vehicle.contactNumber}
                          </Typography>
                        </>
                      ) : (
                        <Typography variant="body2" color="textSecondary">
                          No customer assigned
                        </Typography>
                      )}
                    </TableCell>
                    <TableCell>{vehicle.VIN}</TableCell>
                    <TableCell>{vehicle.licensePlate}</TableCell>
                    <TableCell>
                      {vehicle.lastServiceDate 
                        ? new Date(vehicle.lastServiceDate).toLocaleDateString()
                        : 'No service history'}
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

export default VehicleManagement;

