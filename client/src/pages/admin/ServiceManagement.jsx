import React, { useState, useEffect } from 'react';
import {
  Container,
  Typography,
  Box,
  Paper,
  Table,
  TableBody,
  TableCell,
  TableContainer,
  TableHead,
  TableRow,
  Chip,
  CircularProgress,
  IconButton,
  Menu,
  MenuItem,
  Tabs,
  Tab,
  Alert,
  Button,
  Dialog,
  DialogTitle,
  DialogContent,
  DialogActions,
  FormControl,
  InputLabel,
  Select,
  TextField,
  Grid,
  List,
  ListItem,
  ListItemText,
  ListItemSecondaryAction,
  Divider,
} from '@mui/material';
import { 
  MoreVert as MoreVertIcon,
  Add as AddIcon,
  Delete as DeleteIcon,
  Build as BuildIcon
} from '@mui/icons-material';
import Layout from '../../components/Layout'; // Ensure Layout is imported
import api from '../../config/api';

const getStatusColor = (status) => {
  switch (status) {
    case 'pending':
      return 'warning';
    case 'confirmed':
      return 'info';
    case 'in_progress':
      return 'primary';
    case 'completed':
      return 'success';
    case 'cancelled':
      return 'error';
    default:
      return 'default';
  }
};

const formatDate = (dateString) => {
  return new Date(dateString).toLocaleDateString('en-US', {
    year: 'numeric',
    month: 'long',
    day: 'numeric',
  });
};

function ServiceManagement() {
  const [services, setServices] = useState([]);
  const [filteredServices, setFilteredServices] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [anchorEl, setAnchorEl] = useState(null);
  const [selectedService, setSelectedService] = useState(null);
  const [activeTab, setActiveTab] = useState('all');
  const [statusUpdateError, setStatusUpdateError] = useState(null); // New state for status update errors

  // New state variables for parts management
  const [partsDialogOpen, setPartsDialogOpen] = useState(false);
  const [inventoryItems, setInventoryItems] = useState([]);
  const [inventoryLoading, setInventoryLoading] = useState(false);
  const [serviceParts, setServiceParts] = useState([]);
  const [selectedPartId, setSelectedPartId] = useState('');
  const [partQuantity, setPartQuantity] = useState(1);
  const [selectedParts, setSelectedParts] = useState([]);
  const [addPartError, setAddPartError] = useState(null);
  const [addPartSuccess, setAddPartSuccess] = useState(null);

  useEffect(() => {
    fetchServices();
  }, []);

  useEffect(() => {
    filterServices(activeTab);
  }, [services, activeTab]);

  const fetchServices = async () => {
    try {
      const token = localStorage.getItem('adminToken');
      if (!token) {
        setError('No authentication token found');
        return;
      }

      // Corrected Endpoint: Use /api/services/all for fetching all services
      const response = await api.get('/services/all', {
        headers: { Authorization: `Bearer ${token}` }
      });
      setServices(response.data);
    } catch (error) {
      console.error('Error fetching services:', error);
      setError(error.response?.data?.message || 'Error fetching services');
    } finally {
      setLoading(false);
    }
  };

  // Add new function to fetch inventory items
  const fetchInventoryItems = async () => {
    try {
      setInventoryLoading(true);
      const token = localStorage.getItem('adminToken');
      
      const response = await api.get('/admin/inventory', {
        headers: { Authorization: `Bearer ${token}` }
      });
      
      setInventoryItems(response.data);
    } catch (error) {
      console.error('Error fetching inventory:', error);
      setAddPartError('Failed to load inventory items');
    } finally {
      setInventoryLoading(false);
    }
  };

  // Add function to fetch service parts
  const fetchServiceParts = async (serviceId) => {
    try {
      setInventoryLoading(true);
      const token = localStorage.getItem('adminToken');
      
      const response = await api.get(`/admin/services/${serviceId}/parts`, {
        headers: { Authorization: `Bearer ${token}` }
      });
      
      setServiceParts(response.data);
    } catch (error) {
      console.error('Error fetching service parts:', error);
      setAddPartError('Failed to load service parts');
    } finally {
      setInventoryLoading(false);
    }
  };

  // Manage the parts dialog
  const handleOpenPartsDialog = (service) => {
    setSelectedService(service);
    setSelectedParts([]);
    setAddPartError(null);
    setAddPartSuccess(null);
    fetchInventoryItems();
    fetchServiceParts(service.serviceID);
    setPartsDialogOpen(true);
  };

  const handleClosePartsDialog = () => {
    setPartsDialogOpen(false);
    setSelectedService(null);
    setSelectedParts([]);
    setServiceParts([]);
  };

  // Add a part to the selected parts list
  const handleAddPartToList = () => {
    if (!selectedPartId || partQuantity <= 0) {
      setAddPartError('Please select a part and enter a valid quantity');
      return;
    }
    
    // Find the selected inventory item
    const inventoryItem = inventoryItems.find(item => item.itemID.toString() === selectedPartId.toString());
    
    if (!inventoryItem) {
      setAddPartError('Selected part not found in inventory');
      return;
    }
    
    if (inventoryItem.quantity < partQuantity) {
      setAddPartError(`Not enough quantity available. Maximum available: ${inventoryItem.quantity}`);
      return;
    }
    
    // Check if this part is already in the list
    const existingPartIndex = selectedParts.findIndex(part => part.itemID.toString() === selectedPartId.toString());
    
    if (existingPartIndex >= 0) {
      // Update quantity of existing part
      const updatedParts = [...selectedParts];
      updatedParts[existingPartIndex].quantity += partQuantity;
      
      // Check if the updated quantity exceeds available
      if (updatedParts[existingPartIndex].quantity > inventoryItem.quantity) {
        setAddPartError(`Total quantity exceeds available stock. Maximum available: ${inventoryItem.quantity}`);
        return;
      }
      
      setSelectedParts(updatedParts);
    } else {
      // Add new part to list
      setSelectedParts([
        ...selectedParts,
        {
          itemID: inventoryItem.itemID,
          itemName: inventoryItem.itemName,
          quantity: partQuantity,
          unitPrice: inventoryItem.unitPrice
        }
      ]);
    }
    
    // Reset selection
    setAddPartError(null);
    setSelectedPartId('');
    setPartQuantity(1);
  };

  // Remove a part from the selected parts list
  const handleRemovePartFromList = (index) => {
    const updatedParts = [...selectedParts];
    updatedParts.splice(index, 1);
    setSelectedParts(updatedParts);
  };

  // Submit the parts to be added to the service
  const handleSubmitParts = async () => {
    if (selectedParts.length === 0) {
      setAddPartError('Please add at least one part');
      return;
    }
    
    try {
      setAddPartError(null);
      setAddPartSuccess(null);
      
      const token = localStorage.getItem('adminToken');
      
      // Endpoint for adding parts remains under /api/admin
      const response = await api.post(
        `/admin/services/${selectedService.serviceID}/parts`,
        { items: selectedParts },
        { 
          headers: { 
            Authorization: `Bearer ${token}`,
            'Content-Type': 'application/json'
          }
        }
      );
      
      console.log('Parts added successfully:', response.data);
      setAddPartSuccess('Parts added successfully and inventory updated');
      setSelectedParts([]);
      
      // Refresh the parts list for this service
      fetchServiceParts(selectedService.serviceID);
      
      // Refresh inventory
      fetchInventoryItems();
    } catch (error) {
      console.error('Error adding parts:', error);
      
      // Detailed error logging
      if (error.response) {
        // The request was made and the server responded with a status code
        // that falls out of the range of 2xx
        console.error('Error response:', {
          data: error.response.data,
          status: error.response.status,
          headers: error.response.headers
        });
        setAddPartError(`Error ${error.response.status}: ${error.response.data.message || 'Unknown server error'}`);
      } else if (error.request) {
        // The request was made but no response was received
        console.error('Error request:', error.request);
        setAddPartError('No response received from server. Check your network connection.');
      } else {
        // Something happened in setting up the request
        console.error('Error message:', error.message);
        setAddPartError(`Request error: ${error.message}`);
      }
    }
  };

  const filterServices = (status) => {
    if (status === 'all') {
      setFilteredServices(services);
    } else {
      setFilteredServices(services.filter(service => service.serviceStatus === status));
    }
  };

  const handleTabChange = (event, newValue) => {
    setActiveTab(newValue);
  };

  const handleStatusUpdate = async (newStatus) => {
    setStatusUpdateError(null); 
    try {
      const token = localStorage.getItem('adminToken');
      if (!token) {
        setStatusUpdateError('Authentication token not found. Please log in again.');
        handleMenuClose(); // Close menu
        return;
      }
      if (!selectedService) {
         setStatusUpdateError('No service selected for update.');
         handleMenuClose(); // Close menu
         return;
      }

      // Corrected Endpoint: Use /api/services/:id/status for updating status
      await api.patch(
        `/services/${selectedService.serviceID}/status`,
        { serviceStatus: newStatus },
        { headers: { Authorization: `Bearer ${token}` } }
      );

      // Update local state ONLY on success
      setServices(prevServices => prevServices.map(service =>
        service.serviceID === selectedService.serviceID
          ? { ...service, serviceStatus: newStatus }
          : service
      ));

      handleMenuClose(); // Close menu on success
    } catch (error) {
      console.error('Error updating service status:', error);
      // Set the specific error state to display to the user
      setStatusUpdateError(error.response?.data?.message || 'Failed to update service status. Please try again.');
      handleMenuClose(); // Close menu even on error
    }
  };

  const handleMenuClick = (event, service) => {
    setAnchorEl(event.currentTarget);
    setSelectedService(service);
  };

  const handleMenuClose = () => {
    setAnchorEl(null);
    // Keep selectedService until the update attempt is finished or dialog closed
    // setSelectedService(null); // Don't nullify here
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
          Service Management
        </Typography>

        {/* Display general fetch error */}
        {error && (
          <Alert severity="error" sx={{ mb: 2 }}>
            {error}
          </Alert>
        )}

        {/* Display status update error */}
        {statusUpdateError && (
           <Alert severity="error" sx={{ mb: 2 }} onClose={() => setStatusUpdateError(null)}>
             {statusUpdateError}
           </Alert>
        )}

        <Box sx={{ borderBottom: 1, borderColor: 'divider', mb: 3 }}>
          <Tabs
            value={activeTab}
            onChange={handleTabChange}
            variant="scrollable"
            scrollButtons="auto"
          >
            <Tab label="All Services" value="all" />
            <Tab label="Pending" value="pending" />
            <Tab label="In Progress" value="in_progress" />
            <Tab label="Completed" value="completed" />
            <Tab label="Cancelled" value="cancelled" />
          </Tabs>
        </Box>

        {filteredServices.length === 0 ? (
          <Alert severity="info">
            No {activeTab !== 'all' ? activeTab : ''} services found.
          </Alert>
        ) : (
          <TableContainer component={Paper}>
            <Table>
              <TableHead>
                <TableRow>
                  <TableCell>Service ID</TableCell>
                  <TableCell>Customer</TableCell>
                  <TableCell>Vehicle</TableCell>
                  <TableCell>Service Type</TableCell>
                  <TableCell>Description</TableCell>
                  <TableCell>Service Date</TableCell>
                  <TableCell>Status</TableCell>
                  <TableCell>Actions</TableCell>
                </TableRow>
              </TableHead>
              <TableBody>
                {filteredServices.map((service) => (
                  <TableRow key={service.serviceID}>
                    <TableCell>#{service.serviceID}</TableCell>
                    <TableCell>{service.customerName}</TableCell>
                    <TableCell>
                      {service.make} {service.model}
                      <br />
                      <Typography variant="caption" color="text.secondary">
                        {service.licensePlate}
                      </Typography>
                    </TableCell>
                    <TableCell>{service.serviceType}</TableCell>
                    <TableCell>{service.description}</TableCell>
                    <TableCell>{formatDate(service.serviceDate)}</TableCell>
                    <TableCell>
                      <Chip
                        label={service.serviceStatus.replace('_', ' ')}
                        color={getStatusColor(service.serviceStatus)}
                        size="small"
                      />
                    </TableCell>
                    <TableCell>
                      <Box sx={{ display: 'flex' }}>
                        <IconButton
                          size="small"
                          onClick={(e) => handleMenuClick(e, service)}
                          disabled={['completed', 'cancelled'].includes(service.serviceStatus)}
                        >
                          <MoreVertIcon />
                        </IconButton>
                        
                        {/* Add button for managing parts */}
                        <IconButton
                          size="small"
                          color="primary"
                          onClick={() => handleOpenPartsDialog(service)}
                          title="Manage Parts"
                          disabled={service.serviceStatus === 'cancelled'}
                        >
                          <BuildIcon />
                        </IconButton>
                      </Box>
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </TableContainer>
        )}

        <Menu
          anchorEl={anchorEl}
          open={Boolean(anchorEl)}
          onClose={handleMenuClose}
        >
          {/* Disable options based on current status */}
          <MenuItem
            onClick={() => handleStatusUpdate('confirmed')}
            disabled={selectedService?.serviceStatus !== 'pending'}
          >
            Confirm Service
          </MenuItem>
          <MenuItem
            onClick={() => handleStatusUpdate('in_progress')}
            // Allow moving to in_progress from pending or confirmed
            disabled={!['pending', 'confirmed'].includes(selectedService?.serviceStatus)}
          >
            Mark In Progress
          </MenuItem>
          <MenuItem
            onClick={() => handleStatusUpdate('completed')}
            // Only allow completing if it's currently in_progress
            disabled={selectedService?.serviceStatus !== 'in_progress'}
          >
            Mark Completed
          </MenuItem>
          <MenuItem
            onClick={() => handleStatusUpdate('cancelled')}
            // Allow cancelling unless already completed or cancelled
            disabled={['completed', 'cancelled'].includes(selectedService?.serviceStatus)}
          >
            Cancel Service
          </MenuItem>
        </Menu>
        
        {/* Parts Management Dialog */}
        <Dialog
          open={partsDialogOpen}
          onClose={handleClosePartsDialog}
          maxWidth="md"
          fullWidth
        >
          <DialogTitle>
            Manage Parts for Service #{selectedService?.serviceID} 
            ({selectedService?.make} {selectedService?.model})
          </DialogTitle>
          <DialogContent>
            <Grid container spacing={3}>
              {/* Left column - Add parts */}
              <Grid item xs={12} md={6}>
                <Typography variant="h6" gutterBottom>
                  Add Parts
                </Typography>
                
                {addPartError && (
                  <Alert severity="error" sx={{ mb: 2 }}>
                    {addPartError}
                  </Alert>
                )}
                
                {addPartSuccess && (
                  <Alert severity="success" sx={{ mb: 2 }}>
                    {addPartSuccess}
                  </Alert>
                )}
                
                <Grid container spacing={2}>
                  <Grid item xs={7}>
                    <FormControl fullWidth>
                      <InputLabel id="part-select-label">Select Part</InputLabel>
                      <Select
                        labelId="part-select-label"
                        value={selectedPartId}
                        onChange={(e) => setSelectedPartId(e.target.value)}
                        label="Select Part"
                        disabled={inventoryLoading}
                      >
                        {inventoryItems.map((item) => (
                          <MenuItem 
                            key={item.itemID} 
                            value={item.itemID}
                            disabled={item.quantity <= 0}
                          >
                            {item.itemName} ({item.quantity} in stock)
                          </MenuItem>
                        ))}
                      </Select>
                    </FormControl>
                  </Grid>
                  <Grid item xs={3}>
                    <TextField
                      label="Quantity"
                      type="number"
                      value={partQuantity}
                      onChange={(e) => setPartQuantity(parseInt(e.target.value) || 0)}
                      inputProps={{ min: 1 }}
                      fullWidth
                    />
                  </Grid>
                  <Grid item xs={2}>
                    <Button
                      variant="contained"
                      color="primary"
                      startIcon={<AddIcon />}
                      onClick={handleAddPartToList}
                      disabled={!selectedPartId || partQuantity <= 0 || inventoryLoading}
                      sx={{ height: '100%' }}
                    >
                      Add
                    </Button>
                  </Grid>
                </Grid>
                
                <Box sx={{ mt: 3 }}>
                  <Typography variant="subtitle1" gutterBottom>
                    Parts to Add:
                  </Typography>
                  
                  {selectedParts.length === 0 ? (
                    <Alert severity="info">No parts selected</Alert>
                  ) : (
                    <List>
                      {selectedParts.map((part, index) => (
                        <React.Fragment key={index}>
                          <ListItem>
                            <ListItemText
                              primary={part.itemName}
                              secondary={`Quantity: ${part.quantity} × Rs.${parseFloat(part.unitPrice).toFixed(2)} = $${(part.quantity * parseFloat(part.unitPrice)).toFixed(2)}`}
                            />
                            <ListItemSecondaryAction>
                              <IconButton 
                                edge="end" 
                                aria-label="delete"
                                onClick={() => handleRemovePartFromList(index)}
                              >
                                <DeleteIcon />
                              </IconButton>
                            </ListItemSecondaryAction>
                          </ListItem>
                          {index < selectedParts.length - 1 && <Divider />}
                        </React.Fragment>
                      ))}
                    </List>
                  )}
                  
                  {selectedParts.length > 0 && (
                    <Box sx={{ mt: 2, display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                      <Typography variant="subtitle1">
                        Total: ${selectedParts.reduce((total, part) => total + (part.quantity * part.unitPrice), 0).toFixed(2)}
                      </Typography>
                      <Button
                        variant="contained"
                        color="primary"
                        onClick={handleSubmitParts}
                        disabled={inventoryLoading}
                      >
                        Add Parts to Service
                      </Button>
                    </Box>
                  )}
                </Box>
              </Grid>
              
              {/* Right column - Parts already used */}
              <Grid item xs={12} md={6}>
                <Typography variant="h6" gutterBottom>
                  Parts Used in This Service
                </Typography>
                
                {inventoryLoading ? (
                  <Box display="flex" justifyContent="center" padding={4}>
                    <CircularProgress />
                  </Box>
                ) : serviceParts.length === 0 ? (
                  <Alert severity="info">No parts have been added to this service</Alert>
                ) : (
                  <>
                    <TableContainer component={Paper} sx={{ mb: 2 }}>
                      <Table size="small">
                        <TableHead>
                          <TableRow>
                            <TableCell>Part</TableCell>
                            <TableCell align="right">Quantity</TableCell>
                            <TableCell align="right">Unit Price</TableCell>
                            <TableCell align="right">Total</TableCell>
                          </TableRow>
                        </TableHead>
                        <TableBody>
                          {serviceParts.map((part) => (
                            <TableRow key={part.servicePartID}>
                              <TableCell>{part.itemName}</TableCell>
                              <TableCell align="right">{part.quantity}</TableCell>
                              <TableCell align="right">${parseFloat(part.pricePerUnit).toFixed(2)}</TableCell>
                              <TableCell align="right">${parseFloat(part.totalPrice).toFixed(2)}</TableCell>
                            </TableRow>
                          ))}
                        </TableBody>
                      </Table>
                    </TableContainer>
                    
                    <Box sx={{ display: 'flex', justifyContent: 'flex-end' }}>
                      <Typography variant="subtitle1">
                        Total Parts Cost: Rs.{serviceParts.reduce((total, part) => total + parseFloat(part.totalPrice), 0).toFixed(2)}
                      </Typography>
                    </Box>
                  </>
                )}
              </Grid>
            </Grid>
          </DialogContent>
          <DialogActions>
            <Button onClick={handleClosePartsDialog}>Close</Button>
          </DialogActions>
        </Dialog>
      </Container>
    </Layout>
  );
}

export default ServiceManagement;

