import React, { useState, useEffect } from 'react';
import Layout from '../../components/Layout';
import {
  Box,
  Container,
  Typography,
  Button,
  Grid,
  Card,
  CardContent,
  CardActions,
  Dialog,
  DialogTitle,
  DialogContent,
  DialogActions,
  TextField,
  IconButton,
  useTheme,
  Select,
  MenuItem,
  FormControl,
  InputLabel,
} from '@mui/material';
import {
  Add as AddIcon,
  Edit as EditIcon,
  Delete as DeleteIcon,
  DirectionsCar as CarIcon,
  Build as BuildIcon,
} from '@mui/icons-material';
import { useFormik } from 'formik';
import * as Yup from 'yup';
import api from '../../config/api';
import { Formik, Form } from 'formik';

const validationSchema = Yup.object().shape({
  make: Yup.string().required('Make is required'),
  model: Yup.string().required('Model is required'),
  year: Yup.number()
    .required('Year is required')
    .min(1900, 'Year must be after 1900')
    .max(new Date().getFullYear() + 1, 'Year cannot be in the future'),
  licensePlate: Yup.string()
    .required('License plate is required')
    .matches(/^[A-Z0-9]{2,10}$/, 'Invalid license plate format'),
  VIN: Yup.string()
    .required('VIN is required')
    .length(17, 'VIN must be exactly 17 characters')
    .matches(/^[A-HJ-NPR-Z0-9]{17}$/, 'VIN can only contain uppercase letters (except I, O, Q) and numbers')
    .matches(/^[A-HJ-NPR-Z]{3}/, 'First three characters must be letters')
    .matches(/^[A-HJ-NPR-Z]{3}[A-HJ-NPR-Z0-9]{5}[0-9][A-HJ-NPR-Z0-9]{8}$/, 'Invalid VIN format'),
});

const serviceValidationSchema = Yup.object().shape({
  vehicleID: Yup.string().required('Vehicle is required'),
  serviceType: Yup.string().required('Service type is required'),
  description: Yup.string().required('Description is required'),
  serviceDate: Yup.date()
    .required('Service date is required')
    .min(new Date(), 'Date must be in the future'),
});

function VehicleList() {
  const theme = useTheme();
  const [vehicles, setVehicles] = useState([]);
  const [open, setOpen] = useState(false);
  const [openService, setOpenService] = useState(false);
  const [editingVehicle, setEditingVehicle] = useState(null);
  const [loading, setLoading] = useState(true);

  const fetchVehicles = async () => {
    try {
      const token = localStorage.getItem('token');
      const response = await api.get('/vehicles', {
        headers: { Authorization: `Bearer ${token}` }
      });
      setVehicles(response.data);
    } catch (error) {
      console.error('Error fetching vehicles:', error);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchVehicles();
  }, []);

  const handleOpen = (vehicle = null) => {
    if (vehicle) {
      setEditingVehicle(vehicle);
    } else {
      setEditingVehicle(null);
    }
    setOpen(true);
  };

  const handleClose = () => {
    setOpen(false);
    setEditingVehicle(null);
  };

  const handleDelete = async (vehicleId) => {
    if (window.confirm('Are you sure you want to delete this vehicle?')) {
      try {
        const token = localStorage.getItem('token');
        await api.delete(`/vehicles/${vehicleId}`, {
          headers: { Authorization: `Bearer ${token}` }
        });
        fetchVehicles();
      } catch (error) {
        console.error('Error deleting vehicle:', error);
      }
    }
  };

  const handleServiceOpen = () => {
    setOpenService(true);
  };

  const handleServiceClose = () => {
    setOpenService(false);
  };

  return (
    <Layout>
      <Container maxWidth="lg" sx={{ mt: 4, mb: 4 }}>
        <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', mb: 4 }}>
          <Typography variant="h4" component="h1" gutterBottom>
            My Vehicles
          </Typography>
          <Box sx={{ display: 'flex', gap: 2 }}>
            <Button
              variant="contained"
              startIcon={<BuildIcon />}
              onClick={handleServiceOpen}
              color="secondary"
            >
              Book Service
            </Button>
            <Button
              variant="contained"
              startIcon={<AddIcon />}
              onClick={() => handleOpen()}
            >
              Add Vehicle
            </Button>
          </Box>
        </Box>

        <Grid container spacing={3}>
          {vehicles.map((vehicle) => (
            <Grid item xs={12} sm={6} md={4} key={vehicle.vehicleID}>
              <Card sx={{ height: '100%', display: 'flex', flexDirection: 'column' }}>
                <CardContent sx={{ flexGrow: 1 }}>
                  <Box sx={{ display: 'flex', alignItems: 'center', mb: 2 }}>
                    <CarIcon sx={{ fontSize: 40, color: theme.palette.primary.main, mr: 2 }} />
                    <Box>
                      <Typography variant="h6" component="h2">
                        {vehicle.make} {vehicle.model}
                      </Typography>
                      <Typography color="text.secondary">
                        Year: {vehicle.year}
                      </Typography>
                    </Box>
                  </Box>
                  <Typography variant="body2" color="text.secondary" gutterBottom>
                    License Plate: {vehicle.licensePlate}
                  </Typography>
                  <Typography variant="body2" color="text.secondary">
                    VIN: {vehicle.VIN}
                  </Typography>
                </CardContent>
                <CardActions>
                  <Button size="small" onClick={() => handleOpen(vehicle)}>
                    Edit
                  </Button>
                  <Button size="small" color="error" onClick={() => handleDelete(vehicle.vehicleID)}>
                    Delete
                  </Button>
                </CardActions>
              </Card>
            </Grid>
          ))}
        </Grid>

        <Dialog open={openService} onClose={handleServiceClose} maxWidth="sm" fullWidth>
          <DialogTitle>Book a Service</DialogTitle>
          <DialogContent>
            <Formik
              initialValues={{
                vehicleID: '',
                serviceType: '',
                description: '',
                serviceDate: '',
              }}
              validationSchema={serviceValidationSchema}
              onSubmit={async (values) => {
                try {
                  const token = localStorage.getItem('token');
                  if (!token) {
                    console.error('No authentication token found');
                    return;
                  }

                  console.log('Submitting service booking:', values);
                  const response = await api.post(
                    '/services/book',
                    values,
                    { headers: { Authorization: `Bearer ${token}` } }
                  );
                  console.log('Service booking response:', response.data);
                  alert('Service booked successfully!');
                  handleServiceClose();
                } catch (error) {
                  console.error('Error booking service:', error.response?.data || error.message);
                  alert(error.response?.data?.message || 'Error booking service. Please try again.');
                }
              }}
            >
              {({ values, handleChange, handleBlur, errors, touched }) => (
                <Form>
                  <Grid container spacing={2}>
                    <Grid item xs={12}>
                      <FormControl fullWidth error={touched.vehicleID && Boolean(errors.vehicleID)}>
                        <InputLabel>Select Vehicle</InputLabel>
                        <Select
                          name="vehicleID"
                          value={values.vehicleID}
                          onChange={handleChange}
                          onBlur={handleBlur}
                          label="Select Vehicle"
                        >
                          {vehicles.map((vehicle) => (
                            <MenuItem key={vehicle.vehicleID} value={vehicle.vehicleID}>
                              {vehicle.make} {vehicle.model} ({vehicle.licensePlate})
                            </MenuItem>
                          ))}
                        </Select>
                        {touched.vehicleID && errors.vehicleID && (
                          <Typography color="error" variant="caption">
                            {errors.vehicleID}
                          </Typography>
                        )}
                      </FormControl>
                    </Grid>
                    <Grid item xs={12}>
                      <FormControl fullWidth error={touched.serviceType && Boolean(errors.serviceType)}>
                        <InputLabel>Service Type</InputLabel>
                        <Select
                          name="serviceType"
                          value={values.serviceType}
                          onChange={handleChange}
                          onBlur={handleBlur}
                          label="Service Type"
                        >
                          <MenuItem value="maintenance">Maintenance</MenuItem>
                          <MenuItem value="repair">Repair</MenuItem>
                          <MenuItem value="inspection">Inspection</MenuItem>
                          <MenuItem value="diagnostic">Diagnostic</MenuItem>
                          <MenuItem value="other">Other</MenuItem>
                        </Select>
                        {touched.serviceType && errors.serviceType && (
                          <Typography color="error" variant="caption">
                            {errors.serviceType}
                          </Typography>
                        )}
                      </FormControl>
                    </Grid>
                    <Grid item xs={12}>
                      <TextField
                        fullWidth
                        name="description"
                        label="Description"
                        multiline
                        rows={4}
                        value={values.description}
                        onChange={handleChange}
                        onBlur={handleBlur}
                        error={touched.description && Boolean(errors.description)}
                        helperText={touched.description && errors.description}
                      />
                    </Grid>
                    <Grid item xs={12}>
                      <TextField
                        fullWidth
                        name="serviceDate"
                        label="Service Date"
                        type="date"
                        value={values.serviceDate}
                        onChange={handleChange}
                        onBlur={handleBlur}
                        error={touched.serviceDate && Boolean(errors.serviceDate)}
                        helperText={touched.serviceDate && errors.serviceDate}
                        InputLabelProps={{ shrink: true }}
                      />
                    </Grid>
                  </Grid>
                  <DialogActions>
                    <Button onClick={handleServiceClose}>Cancel</Button>
                    <Button type="submit" variant="contained" color="primary">
                      Book Service
                    </Button>
                  </DialogActions>
                </Form>
              )}
            </Formik>
          </DialogContent>
        </Dialog>

        <Dialog open={open} onClose={handleClose} maxWidth="sm" fullWidth>
          <DialogTitle>
            {editingVehicle ? 'Edit Vehicle' : 'Add New Vehicle'}
          </DialogTitle>
          <DialogContent>
            <Formik
              initialValues={editingVehicle || {
                make: '',
                model: '',
                year: '',
                licensePlate: '',
                VIN: '',
              }}
              validationSchema={validationSchema}
              onSubmit={async (values) => {
                try {
                  const token = localStorage.getItem('token');
                  if (!token) {
                    console.error('No authentication token found');
                    return;
                  }

                  console.log('Submitting vehicle data:', values);
                  
                  if (editingVehicle) {
                    const response = await api.put(
                      `/vehicles/${editingVehicle.vehicleID}`,
                      values,
                      { headers: { Authorization: `Bearer ${token}` } }
                    );
                    console.log('Update response:', response.data);
                  } else {
                    const response = await api.post(
                      '/vehicles',
                      values,
                      { headers: { Authorization: `Bearer ${token}` } }
                    );
                    console.log('Add response:', response.data);
                  }
                  
                  await fetchVehicles();
                  handleClose();
                } catch (error) {
                  console.error('Error saving vehicle:', error.response?.data || error.message);
                  alert(error.response?.data?.message || 'Error saving vehicle. Please try again.');
                }
              }}
            >
              {({ values, handleChange, handleBlur, errors, touched }) => (
                <Form>
                  <Grid container spacing={2}>
                    <Grid item xs={12} sm={6}>
                      <TextField
                        fullWidth
                        name="make"
                        label="Make"
                        value={values.make}
                        onChange={handleChange}
                        onBlur={handleBlur}
                        error={touched.make && Boolean(errors.make)}
                        helperText={touched.make && errors.make}
                        sx={{ mb: 2 }}
                      />
                    </Grid>
                    <Grid item xs={12} sm={6}>
                      <TextField
                        fullWidth
                        name="model"
                        label="Model"
                        value={values.model}
                        onChange={handleChange}
                        onBlur={handleBlur}
                        error={touched.model && Boolean(errors.model)}
                        helperText={touched.model && errors.model}
                        sx={{ mb: 2 }}
                      />
                    </Grid>
                    <Grid item xs={12} sm={6}>
                      <TextField
                        fullWidth
                        name="year"
                        label="Year"
                        type="number"
                        value={values.year}
                        onChange={handleChange}
                        onBlur={handleBlur}
                        error={touched.year && Boolean(errors.year)}
                        helperText={touched.year && errors.year}
                        sx={{ mb: 2 }}
                      />
                    </Grid>
                    <Grid item xs={12} sm={6}>
                      <TextField
                        fullWidth
                        name="licensePlate"
                        label="License Plate"
                        value={values.licensePlate}
                        onChange={handleChange}
                        onBlur={handleBlur}
                        error={touched.licensePlate && Boolean(errors.licensePlate)}
                        helperText={touched.licensePlate && errors.licensePlate}
                        sx={{ mb: 2 }}
                      />
                    </Grid>
                    <Grid item xs={12}>
                      <TextField
                        fullWidth
                        name="VIN"
                        label="VIN"
                        value={values.VIN}
                        onChange={handleChange}
                        onBlur={handleBlur}
                        error={touched.VIN && Boolean(errors.VIN)}
                        helperText={touched.VIN && errors.VIN}
                        sx={{ mb: 2 }}
                      />
                    </Grid>
                  </Grid>
                  <DialogActions>
                    <Button onClick={handleClose}>Cancel</Button>
                    <Button type="submit" variant="contained" color="primary">
                      {editingVehicle ? 'Update' : 'Add'}
                    </Button>
                  </DialogActions>
                </Form>
              )}
            </Formik>
          </DialogContent>
        </Dialog>
      </Container>
    </Layout>
  );
}

export default VehicleList;

