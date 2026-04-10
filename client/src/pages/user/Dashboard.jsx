import React, { useState, useEffect } from 'react';
import Layout from '../../components/Layout';
import { 
  Typography, 
  Container, 
  Grid, 
  Paper, 
  Box, 
  Avatar, 
  Divider,
  Card,
  CardContent,
  CircularProgress
} from '@mui/material';
import api from '../../config/api';
import { Person as PersonIcon } from '@mui/icons-material';

function Dashboard() {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  useEffect(() => {
    const fetchUserData = async () => {
      try {
        // First get basic user info from localStorage
        const storedUser = JSON.parse(localStorage.getItem('user'));
        if (!storedUser) {
          setError('User data not found');
          setLoading(false);
          return;
        }

        // Set initial user data
        setUser({
          id: storedUser.id,
          firstName: storedUser.firstName,
          lastName: storedUser.lastName,
          email: storedUser.email
        });

        // Fetch complete user profile including address
        const token = localStorage.getItem('token');
        if (!token) {
          setError('Authentication token not found');
          setLoading(false);
          return;
        }

        // Corrected API endpoint from 'customer/profile' to 'customers/profile'
        const response = await api.get(`/customers/profile`, {
          headers: { Authorization: `Bearer ${token}` }
        });

        console.log('Profile data received:', response.data);
        setUser(response.data);
      } catch (error) {
        console.error('Error fetching user data:', error);
        setError('Failed to load complete user data');
      } finally {
        setLoading(false);
      }
    };

    fetchUserData();
  }, []);

  if (loading) {
    return (
      <Layout>
        <Container sx={{ mt: 4 }}>
          <Box display="flex" justifyContent="center" alignItems="center" minHeight="60vh">
            <CircularProgress />
          </Box>
        </Container>
      </Layout>
    );
  }

  return (
    <Layout>
      <Container sx={{ mt: 4 }}>
        <Typography variant="h4" component="h1" gutterBottom>
          Welcome, User!
        </Typography>
        
        <Grid container spacing={3}>
          {/* User Profile Card */}
          <Grid item xs={12} md={4}>
            <Paper elevation={3} sx={{ p: 3 }}>
              <Box display="flex" flexDirection="column" alignItems="center" mb={2}>
                <Avatar sx={{ width: 100, height: 100, mb: 2, bgcolor: 'primary.main' }}>
                  <PersonIcon fontSize="large" />
                </Avatar>
                <Typography variant="h5" align="center" gutterBottom>
                  User Dashboard
                </Typography>
                <Typography variant="body1" color="textSecondary" align="center">
                  
                </Typography>
              </Box>
              
              <Divider sx={{ my: 2 }} />
              
              <Box>
                <Typography variant="subtitle1" fontWeight="bold" gutterBottom>
                  Contact Information
                </Typography>
                <Typography variant="body1" paragraph>
                  <strong>Address:</strong> {user?.address || 'Not provided'}
                </Typography>
                <Typography variant="body1">
                  <strong>Phone:</strong> {user?.contactNumber || 'Not provided'}
                </Typography>
              </Box>
            </Paper>
          </Grid>
          
          {/* Summary Cards */}
          <Grid item xs={12} md={8}>
            <Grid container spacing={2}>
              <Grid item xs={12} sm={6}>
                <Card>
                  <CardContent>
                    <Typography variant="h6" gutterBottom>My Vehicles</Typography>
                    <Typography variant="body2" color="textSecondary">
                      Manage and view all your registered vehicles
                    </Typography>
                  </CardContent>
                </Card>
              </Grid>
              
              <Grid item xs={12} sm={6}>
                <Card>
                  <CardContent>
                    <Typography variant="h6" gutterBottom>Service History</Typography>
                    <Typography variant="body2" color="textSecondary">
                      View your vehicle service history
                    </Typography>
                  </CardContent>
                </Card>
              </Grid>
              
              <Grid item xs={12} sm={6}>
                <Card>
                  <CardContent>
                    <Typography variant="h6" gutterBottom>Billing History</Typography>
                    <Typography variant="body2" color="textSecondary">
                      View your payment history and pending bills
                    </Typography>
                  </CardContent>
                </Card>
              </Grid>
              
              <Grid item xs={12} sm={6}>
                <Card>
                  <CardContent>
                    <Typography variant="h6" gutterBottom>Book a Service</Typography>
                    <Typography variant="body2" color="textSecondary">
                      Schedule a new service appointment
                    </Typography>
                  </CardContent>
                </Card>
              </Grid>
            </Grid>
          </Grid>
        </Grid>
      </Container>
    </Layout>
  );
}

export default Dashboard;

