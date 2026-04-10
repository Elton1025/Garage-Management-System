import React, { useState, useEffect } from 'react';
import Layout from '../../components/Layout';
import {
  Typography,
  Container,
  Box,
  Tabs,
  Tab,
  Paper,
  TextField,
  Button,
  Grid,
  TableContainer,
  Table,
  TableHead,
  TableBody,
  TableRow,
  TableCell,
  IconButton,
  Dialog,
  DialogTitle,
  DialogContent,
  DialogActions,
  FormControl,
  InputLabel,
  Select,
  MenuItem,
  CircularProgress,
  Alert,
  Divider,
  Tooltip,
} from '@mui/material';
import {
  Add as AddIcon,
  Edit as EditIcon,
  Delete as DeleteIcon,
  Refresh as RefreshIcon,
} from '@mui/icons-material';
import api from '../../config/api';

function InventoryManagement() {
  const [tabValue, setTabValue] = useState(0);
  const [inventoryItems, setInventoryItems] = useState([]);
  const [suppliers, setSuppliers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [openInventoryDialog, setOpenInventoryDialog] = useState(false);
  const [openSupplierDialog, setOpenSupplierDialog] = useState(false);
  const [editMode, setEditMode] = useState(false);
  const [currentItem, setCurrentItem] = useState(null);
  const [currentSupplier, setCurrentSupplier] = useState(null);

  // Form states for inventory item
  const [itemName, setItemName] = useState('');
  const [itemDescription, setItemDescription] = useState('');
  const [quantity, setQuantity] = useState('');
  const [unitPrice, setUnitPrice] = useState('');
  const [selectedSupplierId, setSelectedSupplierId] = useState('');

  // Form states for supplier
  const [supplierName, setSupplierName] = useState('');
  const [contactInformation, setContactInformation] = useState('');
  const [address, setAddress] = useState('');

  useEffect(() => {
    fetchInventoryData();
  }, []);

  const fetchInventoryData = async () => {
    try {
      setLoading(true);
      const token = localStorage.getItem('adminToken');
      
      if (!token) {
        setError('Authentication token not found. Please log in again.');
        setLoading(false);
        return;
      }

      console.log('Admin token from localStorage:', token);
      
      // Try to decode the token to see its contents (client-side only)
      try {
        // This is just for debugging - not secure for production
        const base64Url = token.split('.')[1];
        const base64 = base64Url.replace(/-/g, '+').replace(/_/g, '/');
        const jsonPayload = decodeURIComponent(atob(base64).split('').map(function(c) {
          return '%' + ('00' + c.charCodeAt(0).toString(16)).slice(-2);
        }).join(''));

        console.log('Decoded admin token payload:', JSON.parse(jsonPayload));
      } catch (e) {
        console.error('Error decoding token (just for debugging):', e);
      }

      // Fetch inventory items
      const inventoryResponse = await api.get('/admin/inventory', {
        headers: { Authorization: `Bearer ${token}` }
      });
      
      // Fetch suppliers
      const suppliersResponse = await api.get('/admin/suppliers', {
        headers: { Authorization: `Bearer ${token}` }
      });

      setInventoryItems(inventoryResponse.data);
      setSuppliers(suppliersResponse.data);
      setError(null);
    } catch (err) {
      console.error('Error fetching inventory data:', err);
      if (err.response?.status === 403) {
        setError('You do not have admin privileges. Please log in with an admin account.');
      } else {
        setError('Failed to fetch inventory data. Please try again later.');
      }
    } finally {
      setLoading(false);
    }
  };

  const handleTabChange = (event, newValue) => {
    setTabValue(newValue);
  };

  // Inventory Item Handlers
  const openAddInventoryDialog = () => {
    setEditMode(false);
    setItemName('');
    setItemDescription('');
    setQuantity('');
    setUnitPrice('');
    setSelectedSupplierId('');
    setOpenInventoryDialog(true);
  };

  const openEditInventoryDialog = (item) => {
    setEditMode(true);
    setCurrentItem(item);
    setItemName(item.itemName);
    setItemDescription(item.description || '');
    setQuantity(item.quantity.toString());
    setUnitPrice(item.unitPrice.toString());
    setSelectedSupplierId(item.supplierID ? item.supplierID.toString() : '');
    setOpenInventoryDialog(true);
  };

  const handleInventoryDialogClose = () => {
    setOpenInventoryDialog(false);
  };

  const handleSubmitInventory = async () => {
    try {
      const token = localStorage.getItem('adminToken');
      
      const inventoryData = {
        itemName,
        description: itemDescription,
        quantity: parseInt(quantity, 10),
        unitPrice: parseFloat(unitPrice),
        supplierID: selectedSupplierId ? parseInt(selectedSupplierId, 10) : null
      };

      if (editMode && currentItem) {
        // Update existing item
        await api.put(
          `/admin/inventory/${currentItem.itemID}`,
          inventoryData,
          { headers: { Authorization: `Bearer ${token}` } }
        );
      } else {
        // Add new item
        await api.post(
          '/admin/inventory',
          inventoryData,
          { headers: { Authorization: `Bearer ${token}` } }
        );
      }

      // Refresh inventory data
      fetchInventoryData();
      handleInventoryDialogClose();

    } catch (err) {
      console.error('Error saving inventory item:', err);
      alert('Failed to save inventory item. Please try again.');
    }
  };

  const handleDeleteInventoryItem = async (itemId) => {
    if (window.confirm('Are you sure you want to delete this inventory item?')) {
      try {
        const token = localStorage.getItem('adminToken');
        
        await api.delete(
          `/admin/inventory/${itemId}`,
          { headers: { Authorization: `Bearer ${token}` } }
        );

        // Remove item from state
        setInventoryItems(inventoryItems.filter(item => item.itemID !== itemId));
      } catch (err) {
        console.error('Error deleting inventory item:', err);
        alert('Failed to delete inventory item. It may be referenced by other records.');
      }
    }
  };

  // Supplier Handlers
  const openAddSupplierDialog = () => {
    setEditMode(false);
    setSupplierName('');
    setContactInformation('');
    setAddress('');
    setOpenSupplierDialog(true);
  };

  const openEditSupplierDialog = (supplier) => {
    setEditMode(true);
    setCurrentSupplier(supplier);
    setSupplierName(supplier.supplierName);
    setContactInformation(supplier.contactInformation || '');
    setAddress(supplier.address || '');
    setOpenSupplierDialog(true);
  };

  const handleSupplierDialogClose = () => {
    setOpenSupplierDialog(false);
  };

  const handleSubmitSupplier = async () => {
    try {
      const token = localStorage.getItem('adminToken');
      
      if (!token) {
        alert('Authentication token not found. Please log in again.');
        return;
      }
      
      console.log('Submitting supplier data:', {
        supplierName,
        contactInformation,
        address
      });
      
      const supplierData = {
        supplierName,
        contactInformation,
        address
      };

      let response;
      if (editMode && currentSupplier) {
        // Update existing supplier
        response = await api.put(
          `/admin/suppliers/${currentSupplier.supplierID}`,
          supplierData,
          { headers: { Authorization: `Bearer ${token}` } }
        );
        console.log('Supplier update response:', response.data);
      } else {
        // Add new supplier
        response = await api.post(
          '/admin/suppliers',
          supplierData,
          { headers: { Authorization: `Bearer ${token}` } }
        );
        console.log('Supplier creation response:', response.data);
      }

      // Refresh supplier data
      fetchInventoryData();
      handleSupplierDialogClose();

    } catch (err) {
      console.error('Error saving supplier:', err);
      
      // Provide more detailed error information
      if (err.response) {
        console.error('Error response:', err.response.data);
        console.error('Error status:', err.response.status);
        alert(`Failed to save supplier: ${err.response.data?.message || err.response.statusText || 'Unknown error'}`);
      } else if (err.request) {
        console.error('No response received:', err.request);
        alert('Failed to save supplier: No response received from the server. Please check your connection.');
      } else {
        console.error('Error message:', err.message);
        alert(`Failed to save supplier: ${err.message}`);
      }
    }
  };

  const handleDeleteSupplier = async (supplierId) => {
    if (window.confirm('Are you sure you want to delete this supplier?')) {
      try {
        const token = localStorage.getItem('adminToken');
        
        await api.delete(
          `/admin/suppliers/${supplierId}`,
          { headers: { Authorization: `Bearer ${token}` } }
        );

        // Remove supplier from state
        setSuppliers(suppliers.filter(supplier => supplier.supplierID !== supplierId));
      } catch (err) {
        console.error('Error deleting supplier:', err);
        alert('Failed to delete supplier. It may be referenced by inventory items.');
      }
    }
  };

  // Format currency
  const formatCurrency = (amount) => {
    return new Intl.NumberFormat('en-IN', {
      style: 'currency',
      currency: 'INR',
      maximumFractionDigits: 2
    }).format(amount);
  };

  // Get supplier name by ID
  const getSupplierName = (supplierId) => {
    const supplier = suppliers.find(s => s.supplierID === supplierId);
    return supplier ? supplier.supplierName : 'N/A';
  };

  if (loading) {
    return (
      <Layout isAdmin>
        <Container sx={{ mt: 4, mb: 4, textAlign: 'center' }}>
          <CircularProgress />
          <Typography variant="body1" sx={{ mt: 2 }}>
            Loading inventory data...
          </Typography>
        </Container>
      </Layout>
    );
  }

  return (
    <Layout isAdmin>
      <Container sx={{ mt: 4, mb: 4 }}>
        <Box sx={{ mb: 4, display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
          <Typography variant="h4" component="h1">
            Inventory Management
          </Typography>
          <Button 
            variant="outlined" 
            color="primary" 
            startIcon={<RefreshIcon />}
            onClick={fetchInventoryData}
          >
            Refresh
          </Button>
        </Box>

        {error && (
          <Alert severity="error" sx={{ mb: 4 }}>
            {error}
          </Alert>
        )}

        <Paper sx={{ width: '100%', mb: 4 }}>
          <Tabs 
            value={tabValue} 
            onChange={handleTabChange} 
            indicatorColor="primary"
            textColor="primary"
            variant="fullWidth"
          >
            <Tab label="Inventory Items" />
            <Tab label="Suppliers" />
          </Tabs>

          {/* Inventory Items Tab */}
          {tabValue === 0 && (
            <Box sx={{ p: 3 }}>
              <Box sx={{ mb: 3, display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                <Typography variant="h6">
                  Inventory Items ({inventoryItems.length})
                </Typography>
                <Button 
                  variant="contained" 
                  color="primary" 
                  startIcon={<AddIcon />}
                  onClick={openAddInventoryDialog}
                >
                  Add New Item
                </Button>
              </Box>

              {inventoryItems.length === 0 ? (
                <Alert severity="info">No inventory items found. Add some items to get started.</Alert>
              ) : (
                <TableContainer component={Paper}>
                  <Table>
                    <TableHead>
                      <TableRow>
                        <TableCell>ID</TableCell>
                        <TableCell>Item Name</TableCell>
                        <TableCell>Description</TableCell>
                        <TableCell>Quantity</TableCell>
                        <TableCell>Unit Price</TableCell>
                        <TableCell>Supplier</TableCell>
                        <TableCell>Actions</TableCell>
                      </TableRow>
                    </TableHead>
                    <TableBody>
                      {inventoryItems.map((item) => (
                        <TableRow key={item.itemID}>
                          <TableCell>{item.itemID}</TableCell>
                          <TableCell>{item.itemName}</TableCell>
                          <TableCell>{item.description || 'N/A'}</TableCell>
                          <TableCell>{item.quantity}</TableCell>
                          <TableCell>{formatCurrency(item.unitPrice)}</TableCell>
                          <TableCell>{item.supplierID ? getSupplierName(item.supplierID) : 'N/A'}</TableCell>
                          <TableCell>
                            <Box sx={{ display: 'flex' }}>
                              <Tooltip title="Edit Item">
                                <IconButton 
                                  size="small" 
                                  color="primary"
                                  onClick={() => openEditInventoryDialog(item)}
                                >
                                  <EditIcon fontSize="small" />
                                </IconButton>
                              </Tooltip>
                              <Tooltip title="Delete Item">
                                <IconButton 
                                  size="small" 
                                  color="error"
                                  onClick={() => handleDeleteInventoryItem(item.itemID)}
                                >
                                  <DeleteIcon fontSize="small" />
                                </IconButton>
                              </Tooltip>
                            </Box>
                          </TableCell>
                        </TableRow>
                      ))}
                    </TableBody>
                  </Table>
                </TableContainer>
              )}
            </Box>
          )}

          {/* Suppliers Tab */}
          {tabValue === 1 && (
            <Box sx={{ p: 3 }}>
              <Box sx={{ mb: 3, display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                <Typography variant="h6">
                  Suppliers ({suppliers.length})
                </Typography>
                <Button 
                  variant="contained" 
                  color="primary" 
                  startIcon={<AddIcon />}
                  onClick={openAddSupplierDialog}
                >
                  Add New Supplier
                </Button>
              </Box>

              {suppliers.length === 0 ? (
                <Alert severity="info">No suppliers found. Add some suppliers to get started.</Alert>
              ) : (
                <TableContainer component={Paper}>
                  <Table>
                    <TableHead>
                      <TableRow>
                        <TableCell>ID</TableCell>
                        <TableCell>Supplier Name</TableCell>
                        <TableCell>Contact Information</TableCell>
                        <TableCell>Address</TableCell>
                        <TableCell>Actions</TableCell>
                      </TableRow>
                    </TableHead>
                    <TableBody>
                      {suppliers.map((supplier) => (
                        <TableRow key={supplier.supplierID}>
                          <TableCell>{supplier.supplierID}</TableCell>
                          <TableCell>{supplier.supplierName}</TableCell>
                          <TableCell>{supplier.contactInformation || 'N/A'}</TableCell>
                          <TableCell>{supplier.address || 'N/A'}</TableCell>
                          <TableCell>
                            <Box sx={{ display: 'flex' }}>
                              <Tooltip title="Edit Supplier">
                                <IconButton 
                                  size="small" 
                                  color="primary"
                                  onClick={() => openEditSupplierDialog(supplier)}
                                >
                                  <EditIcon fontSize="small" />
                                </IconButton>
                              </Tooltip>
                              <Tooltip title="Delete Supplier">
                                <IconButton 
                                  size="small" 
                                  color="error"
                                  onClick={() => handleDeleteSupplier(supplier.supplierID)}
                                >
                                  <DeleteIcon fontSize="small" />
                                </IconButton>
                              </Tooltip>
                            </Box>
                          </TableCell>
                        </TableRow>
                      ))}
                    </TableBody>
                  </Table>
                </TableContainer>
              )}
            </Box>
          )}
        </Paper>

        {/* Add/Edit Inventory Item Dialog */}
        <Dialog 
          open={openInventoryDialog} 
          onClose={handleInventoryDialogClose}
          fullWidth
          maxWidth="sm"
        >
          <DialogTitle>{editMode ? 'Edit Inventory Item' : 'Add New Inventory Item'}</DialogTitle>
          <DialogContent>
            <Grid container spacing={2} sx={{ mt: 1 }}>
              <Grid item xs={12}>
                <TextField
                  fullWidth
                  label="Item Name"
                  value={itemName}
                  onChange={(e) => setItemName(e.target.value)}
                  required
                />
              </Grid>
              <Grid item xs={12}>
                <TextField
                  fullWidth
                  label="Description"
                  value={itemDescription}
                  onChange={(e) => setItemDescription(e.target.value)}
                  multiline
                  rows={2}
                />
              </Grid>
              <Grid item xs={12} sm={6}>
                <TextField
                  fullWidth
                  label="Quantity"
                  type="number"
                  value={quantity}
                  onChange={(e) => setQuantity(e.target.value)}
                  inputProps={{ min: 0 }}
                  required
                />
              </Grid>
              <Grid item xs={12} sm={6}>
                <TextField
                  fullWidth
                  label="Unit Price"
                  type="number"
                  value={unitPrice}
                  onChange={(e) => setUnitPrice(e.target.value)}
                  inputProps={{ min: 0, step: "0.01" }}
                  required
                />
              </Grid>
              <Grid item xs={12}>
                <FormControl fullWidth>
                  <InputLabel>Supplier</InputLabel>
                  <Select
                    value={selectedSupplierId}
                    onChange={(e) => setSelectedSupplierId(e.target.value)}
                    label="Supplier"
                  >
                    <MenuItem value="">
                      <em>None</em>
                    </MenuItem>
                    {suppliers.map((supplier) => (
                      <MenuItem key={supplier.supplierID} value={supplier.supplierID}>
                        {supplier.supplierName}
                      </MenuItem>
                    ))}
                  </Select>
                </FormControl>
              </Grid>
            </Grid>
          </DialogContent>
          <DialogActions>
            <Button onClick={handleInventoryDialogClose}>Cancel</Button>
            <Button 
              onClick={handleSubmitInventory} 
              variant="contained" 
              color="primary"
              disabled={!itemName || !quantity || !unitPrice}
            >
              {editMode ? 'Update' : 'Add'}
            </Button>
          </DialogActions>
        </Dialog>

        {/* Add/Edit Supplier Dialog */}
        <Dialog 
          open={openSupplierDialog} 
          onClose={handleSupplierDialogClose}
          fullWidth
          maxWidth="sm"
        >
          <DialogTitle>{editMode ? 'Edit Supplier' : 'Add New Supplier'}</DialogTitle>
          <DialogContent>
            <Grid container spacing={2} sx={{ mt: 1 }}>
              <Grid item xs={12}>
                <TextField
                  fullWidth
                  label="Supplier Name"
                  value={supplierName}
                  onChange={(e) => setSupplierName(e.target.value)}
                  required
                />
              </Grid>
              <Grid item xs={12}>
                <TextField
                  fullWidth
                  label="Contact Information"
                  value={contactInformation}
                  onChange={(e) => setContactInformation(e.target.value)}
                  helperText="Phone number, email, or other contact details"
                />
              </Grid>
              <Grid item xs={12}>
                <TextField
                  fullWidth
                  label="Address"
                  value={address}
                  onChange={(e) => setAddress(e.target.value)}
                  multiline
                  rows={2}
                />
              </Grid>
            </Grid>
          </DialogContent>
          <DialogActions>
            <Button onClick={handleSupplierDialogClose}>Cancel</Button>
            <Button 
              onClick={handleSubmitSupplier} 
              variant="contained" 
              color="primary"
              disabled={!supplierName}
            >
              {editMode ? 'Update' : 'Add'}
            </Button>
          </DialogActions>
        </Dialog>
      </Container>
    </Layout>
  );
}

export default InventoryManagement;

