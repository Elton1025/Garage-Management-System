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
  Chip,
  IconButton,
  Menu,
  MenuItem,
  Button,
  Dialog,
  DialogTitle,
  DialogContent,
  DialogActions,
  TextField,
  Divider,
  Grid,
  Tooltip,
  Card,
  CardContent,
} from '@mui/material';
import {
  MoreVert as MoreVertIcon,
  Add as AddIcon,
  Receipt as ReceiptIcon,
  Download as DownloadIcon,
  Print as PrintIcon,
} from '@mui/icons-material';
import Layout from '../../components/Layout';
import api from '../../config/api';

const formatDate = (dateString) => {
  return new Date(dateString).toLocaleDateString('en-US', {
    year: 'numeric',
    month: 'long',
    day: 'numeric',
  });
};

const formatCurrency = (amount) => {
  return new Intl.NumberFormat('en-IN', {
    style: 'currency',
    currency: 'INR',
    maximumFractionDigits: 2,
  }).format(amount);
};

const getPaymentStatusColor = (status) => {
  switch (status?.toLowerCase()) {
    case 'paid':
      return 'success';
    case 'pending':
      return 'warning';
    case 'overdue':
      return 'error';
    default:
      return 'default';
  }
};

function BillingManagement() {
  const [invoices, setInvoices] = useState([]);
  const [pendingServices, setPendingServices] = useState([]);
  const [loading, setLoading] = useState(true);
  const [serviceLoading, setServiceLoading] = useState(false);
  const [error, setError] = useState(null);
  const [anchorEl, setAnchorEl] = useState(null);
  const [selectedInvoice, setSelectedInvoice] = useState(null); // Will now hold detailed invoice data
  const [openCreateDialog, setOpenCreateDialog] = useState(false);
  const [openServicesDialog, setOpenServicesDialog] = useState(false);
  const [selectedService, setSelectedService] = useState(null);
  const [billAmount, setBillAmount] = useState('');
  const [openInvoiceDialog, setOpenInvoiceDialog] = useState(false);
  const [invoiceLoading, setInvoiceLoading] = useState(false); // Loading state for detailed invoice fetch

  useEffect(() => {
    fetchInvoices();
  }, []);
  const fetchInvoices = async () => {
    try {
      setLoading(true);
      const token = localStorage.getItem('adminToken');
      if (!token) {
        setError('No authentication token found');
        return;
      }

      // Use the correct endpoint to get all invoices
      const response = await api.get('/admin/billing/all', {
        headers: { Authorization: `Bearer ${token}` }
      });
      setInvoices(response.data);
    } catch (error) {
      console.error('Error fetching invoices:', error);
      setError(error.response?.data?.message || 'Error fetching invoices');
    } finally {
      setLoading(false);
    }
  };
  const fetchPendingServicesForBilling = async () => {
    try {
      setServiceLoading(true);
      const token = localStorage.getItem('adminToken');
      if (!token) {
        setError('No authentication token found');
        return;
      }      // Get services that are completed but not yet billed
      const response = await api.get('/admin/billing/pending-services-for-billing', {
        headers: { Authorization: `Bearer ${token}` }
      });
      setPendingServices(response.data);
      setOpenServicesDialog(true);
    } catch (error) {
      console.error('Error fetching pending services:', error);
      alert(error.response?.data?.message || 'Error fetching pending services');
    } finally {
      setServiceLoading(false);
    }
  };

  const handleCreateBill = (service) => {
    setSelectedService(service);
    setOpenServicesDialog(false);
    setOpenCreateDialog(true);
  };
  const handleSubmitBill = async () => {
    try {
      if (!billAmount || isNaN(parseFloat(billAmount)) || parseFloat(billAmount) <= 0) {
        alert('Please enter a valid amount');
        return;
      }

      const token = localStorage.getItem('adminToken');
      const response = await api.post(
        '/admin/billing/create',
        {
          serviceID: selectedService.serviceID,
          totalAmount: parseFloat(billAmount),
          customerID: selectedService.customerID // Add customerID
        },
        { headers: { Authorization: `Bearer ${token}` } }
      );
      
      if (response.data.invoiceID) {
        // Reset form and close dialog
        setBillAmount('');
        setSelectedService(null);
        setOpenCreateDialog(false);
        
        // Refetch both invoices and pending services
        await Promise.all([
          fetchInvoices(),
          fetchPendingServicesForBilling()
        ]);
        
        // Show success message with invoice ID
        alert(`Bill #${response.data.invoiceID} created successfully and service marked as completed`);
      }
    } catch (error) {
      console.error('Error creating bill:', error);
      alert(error.response?.data?.message || 'Error creating bill');
    }
  };

  const handleMenuClick = (event, invoice) => {
    setAnchorEl(event.currentTarget);
    setSelectedInvoice(invoice);
  };

  const handleMenuClose = () => {
    setAnchorEl(null);
    setSelectedInvoice(null);
  };

  const handleStatusUpdate = async (newStatus) => {
    try {
      const token = localStorage.getItem('adminToken');
      await api.patch(
        `/admin/billing/${selectedInvoice.invoiceID}/status`,
        { paymentStatus: newStatus },
        { headers: { Authorization: `Bearer ${token}` } }
      );
      
      // Update local state
      setInvoices(invoices.map(invoice =>
        invoice.invoiceID === selectedInvoice.invoiceID
          ? { ...invoice, paymentStatus: newStatus }
          : invoice
      ));
      
      handleMenuClose();
    } catch (error) {
      console.error('Error updating payment status:', error);
      alert(error.response?.data?.message || 'Error updating payment status');
    }
  };

  const handleViewInvoice = async (invoice) => {
    setInvoiceLoading(true); // Start loading
    setError(null); // Clear previous errors
    try {
      const token = localStorage.getItem('adminToken');
      if (!token) {
        setError('No authentication token found');
        setInvoiceLoading(false);
        return;
      }
      // Fetch detailed invoice data using the new endpoint
      const response = await api.get(`/admin/billing/${invoice.invoiceID}`, {
        headers: { Authorization: `Bearer ${token}` }
      });
      setSelectedInvoice(response.data); // Store detailed data
      setOpenInvoiceDialog(true); // Open the dialog
    } catch (err) {
      console.error('Error fetching detailed invoice:', err);
      setError(err.response?.data?.message || 'Error fetching invoice details');
      setSelectedInvoice(null); // Clear selected invoice on error
    } finally {
      setInvoiceLoading(false); // Stop loading
    }
  };

  const handleCloseInvoiceDialog = () => {
    setOpenInvoiceDialog(false);
  };

  const handlePrintInvoice = () => {
    const printContent = document.getElementById('printable-invoice');
    const originalContents = document.body.innerHTML;
    
    document.body.innerHTML = printContent.innerHTML;
    window.print();
    document.body.innerHTML = originalContents;
    
    // Re-render the component after printing
    window.location.reload();
  };

  const handleDownloadInvoice = () => {
    if (!selectedInvoice) return;
    
    // In a real application, this would make an API call to generate a PDF
    // For now, we'll simulate a download with an alert
    alert(`Invoice #${selectedInvoice.invoiceID} would be downloaded as PDF in a production environment`);
    
    // Alternatively, you could implement client-side PDF generation with a library like jsPDF
    // Example:
    // const doc = new jsPDF();
    // doc.text(`Invoice #${selectedInvoice.invoiceID}`, 10, 10);
    // doc.save(`invoice-${selectedInvoice.invoiceID}.pdf`);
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
        <Box display="flex" justifyContent="space-between" alignItems="center" mb={3}>
          <Typography variant="h4" component="h1">
            Billing Management
          </Typography>
          <Button
            variant="contained"
            color="primary"
            startIcon={<AddIcon />}
            onClick={fetchPendingServicesForBilling}
            disabled={serviceLoading}
          >
            {serviceLoading ? 'Loading...' : 'Create New Bill'}
          </Button>
        </Box>

        {invoices.length === 0 ? (
          <Alert severity="info">No invoices found.</Alert>
        ) : (
          <TableContainer component={Paper}>
            <Table>
              <TableHead>
                <TableRow>
                  <TableCell>Invoice ID</TableCell>
                  <TableCell>Customer</TableCell>
                  <TableCell>Service</TableCell>
                  <TableCell>Invoice Date</TableCell>
                  <TableCell>Total Amount</TableCell>
                  <TableCell>Payment Status</TableCell>
                  <TableCell align="center">Actions</TableCell>
                </TableRow>
              </TableHead>
              <TableBody>
                {invoices.map((invoice) => (
                  <TableRow key={invoice.invoiceID}>
                    <TableCell>#{invoice.invoiceID}</TableCell>
                    <TableCell>{invoice.customerName}</TableCell>
                    <TableCell>{invoice.serviceDescription}</TableCell>
                    <TableCell>{formatDate(invoice.invoiceDate)}</TableCell>
                    <TableCell>{formatCurrency(invoice.totalAmount)}</TableCell>
                    <TableCell>
                      <Chip
                        label={invoice.paymentStatus}
                        color={getPaymentStatusColor(invoice.paymentStatus)}
                        size="small"
                      />
                    </TableCell>
                    <TableCell align="center">
                      <Box sx={{ display: 'flex', justifyContent: 'center' }}>
                        <Tooltip title="View Invoice Details">
                          <IconButton 
                            size="small" 
                            onClick={() => handleViewInvoice(invoice)}
                            color="primary"
                          >
                            <ReceiptIcon />
                          </IconButton>
                        </Tooltip>
                        <Tooltip title="Update Status">
                          <IconButton 
                            size="small"
                            onClick={(e) => handleMenuClick(e, invoice)}
                          >
                            <MoreVertIcon />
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

        {/* Status Update Menu */}
        <Menu
          anchorEl={anchorEl}
          open={Boolean(anchorEl)}
          onClose={handleMenuClose}
        >
          <MenuItem onClick={() => handleStatusUpdate('paid')}>Mark as Paid</MenuItem>
          <MenuItem onClick={() => handleStatusUpdate('pending')}>Mark as Pending</MenuItem>
          <MenuItem onClick={() => handleStatusUpdate('overdue')}>Mark as Overdue</MenuItem>
        </Menu>

        {/* Invoice Details Dialog */}
        <Dialog
          open={openInvoiceDialog}
          onClose={handleCloseInvoiceDialog}
          maxWidth="md"
          fullWidth
        >
          {invoiceLoading ? (
            <DialogContent><Box sx={{ display: 'flex', justifyContent: 'center', p: 3 }}><CircularProgress /></Box></DialogContent>
          ) : selectedInvoice && (
            <>
              <DialogTitle sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                Invoice #{selectedInvoice.invoiceID} {/* Removed Typography wrapper */}
                <Box>
                  <Tooltip title="Download Invoice">
                    <IconButton size="small" onClick={handleDownloadInvoice}>
                      <DownloadIcon />
                    </IconButton>
                  </Tooltip>
                  <Tooltip title="Print Invoice">
                    <IconButton size="small" onClick={handlePrintInvoice}>
                      <PrintIcon />
                    </IconButton>
                  </Tooltip>
                </Box>
              </DialogTitle>
              <DialogContent>
                <div id="printable-invoice">
                  <Box sx={{ mb: 3, mt: 1 }}>
                    <Grid container spacing={2}>
                      {/* Header Section (Existing) */}
                      <Grid item xs={12}>
                        <Paper sx={{ p: 3, mb: 3, bgcolor: 'background.default' }}>
                          <Grid container>
                            <Grid item xs={6}>
                              <Typography variant="h5" gutterBottom>
                                INVOICE
                              </Typography>
                              <Typography variant="body2" gutterBottom>
                                <strong>Invoice #:</strong> {selectedInvoice.invoiceID}
                              </Typography>
                              <Typography variant="body2" gutterBottom>
                                <strong>Date:</strong> {formatDate(selectedInvoice.invoiceDate)}
                              </Typography>
                            </Grid>
                            <Grid item xs={6} sx={{ textAlign: 'right' }}>
                              <Typography variant="h6" gutterBottom>
                                Garage Management System
                              </Typography>
                              <Typography variant="body2">123 Garage Street</Typography>
                              <Typography variant="body2">Automotive City, AC 12345</Typography>
                              <Typography variant="body2">Phone: (555) 123-4567</Typography>
                              <Typography variant="body2">Email: info@garage-management.com</Typography>
                            </Grid>
                          </Grid>
                        </Paper>
                      </Grid>

                      {/* Customer & Vehicle Section (Updated to ensure data is shown) */}
                      <Grid item xs={12} md={6}>
                        <Paper sx={{ p: 3, height: '100%' }}>
                          <Typography variant="h6" gutterBottom>Customer Information</Typography>
                          <Typography variant="body1">{selectedInvoice.customerName}</Typography>
                          {selectedInvoice.customerAddress && (
                            <Typography variant="body2" color="text.secondary" sx={{ mt: 1 }}>
                              {selectedInvoice.customerAddress}
                            </Typography>
                          )}
                          {selectedInvoice.customerEmail && (
                            <Typography variant="body2" color="text.secondary" sx={{ mt: 1 }}>
                              Email: {selectedInvoice.customerEmail}
                            </Typography>
                          )}
                           {selectedInvoice.customerContact && (
                            <Typography variant="body2" color="text.secondary" sx={{ mt: 1 }}>
                              Contact: {selectedInvoice.customerContact}
                            </Typography>
                          )}
                        </Paper>
                      </Grid>
                      <Grid item xs={12} md={6}>
                        <Paper sx={{ p: 3, height: '100%' }}>
                          <Typography variant="h6" gutterBottom>Vehicle Details</Typography>
                          {selectedInvoice.vehicleMake && selectedInvoice.vehicleModel && (
                            <>
                              <Typography variant="body2" color="text.secondary">Vehicle</Typography>
                              <Typography variant="body1">
                                {selectedInvoice.vehicleMake} {selectedInvoice.vehicleModel} {selectedInvoice.vehicleYear && `(${selectedInvoice.vehicleYear})`}
                              </Typography>
                            </>
                          )}
                          {selectedInvoice.vehicleLicensePlate && ( // Display License Plate
                            <>
                              <Typography variant="body2" color="text.secondary" sx={{ mt: 1 }}>License Plate</Typography>
                              <Typography variant="body1">{selectedInvoice.vehicleLicensePlate}</Typography>
                            </>
                          )}
                          {selectedInvoice.vehicleVIN && (
                            <>
                              <Typography variant="body2" color="text.secondary" sx={{ mt: 1 }}>VIN</Typography>
                              <Typography variant="body1">{selectedInvoice.vehicleVIN}</Typography>
                            </>
                          )}
                        </Paper>
                      </Grid>

                      {/* Service Details (Updated to ensure data is shown) */}
                      <Grid item xs={12}>
                        <Paper sx={{ p: 3, mb: 3 }}>
                          <Typography variant="h6" gutterBottom>Service Details</Typography>
                          <Grid container spacing={2}>
                            <Grid item xs={12} sm={4}>
                              <Typography variant="body2" color="text.secondary">Service Type</Typography>
                              <Typography variant="body1">{selectedInvoice.serviceType || 'General Service'}</Typography>
                            </Grid>
                            <Grid item xs={12} sm={4}>
                              <Typography variant="body2" color="text.secondary">Service Date</Typography>
                              <Typography variant="body1">{selectedInvoice.serviceDate ? formatDate(selectedInvoice.serviceDate) : 'N/A'}</Typography>
                            </Grid>
                            <Grid item xs={12} sm={4}>
                              <Typography variant="body2" color="text.secondary">Status</Typography>
                              <Chip
                                label={selectedInvoice.paymentStatus.charAt(0).toUpperCase() + selectedInvoice.paymentStatus.slice(1)}
                                color={getPaymentStatusColor(selectedInvoice.paymentStatus)}
                                size="small"
                              />
                            </Grid>
                          </Grid>
                          <Box sx={{ mt: 2 }}>
                            <Typography variant="body2" color="text.secondary">Description</Typography>
                            <Typography variant="body1">{selectedInvoice.serviceDescription || 'N/A'}</Typography>
                          </Box>
                        </Paper>
                      </Grid>

                      {/* Parts Used Section (New) */}
                      {selectedInvoice.parts && selectedInvoice.parts.length > 0 && (
                        <Grid item xs={12}>
                          <Paper sx={{ p: 3, mb: 3 }}>
                            <Typography variant="h6" gutterBottom>Parts Used</Typography>
                            <TableContainer>
                              <Table size="small">
                                <TableHead>
                                  <TableRow>
                                    <TableCell>Part Name</TableCell>
                                    <TableCell align="right">Quantity</TableCell>
                                    <TableCell align="right">Price/Unit</TableCell>
                                    <TableCell align="right">Total Price</TableCell>
                                  </TableRow>
                                </TableHead>
                                <TableBody>
                                  {selectedInvoice.parts.map((part, index) => (
                                    <TableRow key={index}>
                                      <TableCell>{part.itemName}</TableCell>
                                      <TableCell align="right">{part.quantity}</TableCell>
                                      <TableCell align="right">{formatCurrency(part.pricePerUnit)}</TableCell>
                                      <TableCell align="right">{formatCurrency(part.totalPrice)}</TableCell>
                                    </TableRow>
                                  ))}
                                </TableBody>
                              </Table>
                            </TableContainer>
                          </Paper>
                        </Grid>
                      )}

                      {/* Billing Details (Existing - check if needs adjustment based on parts) */}
                      <Grid item xs={12}>
                        <Paper sx={{ p: 3 }}>
                          <Typography variant="h6" gutterBottom>Payment Summary</Typography>
                          {/* Consider if the breakdown here needs adjustment if parts are listed separately */}
                          <Table size="small">
                            <TableHead>
                              <TableRow>
                                <TableCell>Item</TableCell>
                                <TableCell align="right">Amount</TableCell>
                              </TableRow>
                            </TableHead>
                            <TableBody>
                              <TableRow>
                                <TableCell>Service Charge</TableCell>
                                <TableCell align="right">{formatCurrency(selectedInvoice.totalAmount * 0.8)}</TableCell>
                              </TableRow>
                              <TableRow>
                                <TableCell>Tax (GST)</TableCell>
                                <TableCell align="right">{formatCurrency(selectedInvoice.totalAmount * 0.2)}</TableCell>
                              </TableRow>
                              <TableRow>
                                <TableCell><Typography variant="subtitle2">Total Amount</Typography></TableCell>
                                <TableCell align="right">
                                  <Typography variant="subtitle2">{formatCurrency(selectedInvoice.totalAmount)}</Typography>
                                </TableCell>
                              </TableRow>
                            </TableBody>
                          </Table>

                          <Box sx={{ mt: 4, borderTop: '1px dashed #ccc', pt: 2 }}>
                            <Typography variant="body2" align="center" gutterBottom>
                              Thank you for choosing our service.
                            </Typography>
                            <Typography variant="caption" align="center" display="block">
                              For any queries regarding this invoice, please contact our customer support.
                            </Typography>
                          </Box>
                        </Paper>
                      </Grid>
                    </Grid>
                  </Box>
                </div>
              </DialogContent>
              <DialogActions>
                <Button onClick={handleCloseInvoiceDialog}>Close</Button>
                {selectedInvoice.paymentStatus !== 'paid' && (
                  <Button 
                    variant="contained" 
                    color="success"
                    onClick={() => {
                      handleStatusUpdate('paid');
                      handleCloseInvoiceDialog();
                    }}
                  >
                    Mark as Paid
                  </Button>
                )}
                <Button 
                  variant="contained" 
                  color="primary"
                  onClick={handlePrintInvoice}
                >
                  Print
                </Button>
              </DialogActions>
            </>
          )}
        </Dialog>

        {/* Pending Services Dialog */}
        <Dialog
          open={openServicesDialog}
          onClose={() => setOpenServicesDialog(false)}
          fullWidth
          maxWidth="md"
        >
          <DialogTitle>Select Service to Bill</DialogTitle>
          <DialogContent dividers>
            {pendingServices.length === 0 ? (
              <Alert severity="info">No pending services found that need billing.</Alert>
            ) : (
              <TableContainer>
                <Table>
                  <TableHead>
                    <TableRow>
                      <TableCell>Service ID</TableCell>
                      <TableCell>Customer</TableCell>
                      <TableCell>Vehicle</TableCell>
                      <TableCell>Service Type</TableCell>
                      <TableCell>Service Date</TableCell>
                      <TableCell>Action</TableCell>
                    </TableRow>
                  </TableHead>
                  <TableBody>
                    {pendingServices.map((service) => (
                      <TableRow key={service.serviceID}>
                        <TableCell>#{service.serviceID}</TableCell>
                        <TableCell>{service.customerName}</TableCell>
                        <TableCell>
                          {service.make} {service.model} ({service.year})
                          <br />
                          <Typography variant="caption" color="textSecondary">
                            {service.licensePlate}
                          </Typography>
                        </TableCell>
                        <TableCell>{service.serviceType}</TableCell>
                        <TableCell>{formatDate(service.serviceDate)}</TableCell>
                        <TableCell>
                          <Button
                            variant="outlined"
                            size="small"
                            onClick={() => handleCreateBill(service)}
                          >
                            Create Bill
                          </Button>
                        </TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              </TableContainer>
            )}
          </DialogContent>
          <DialogActions>
            <Button onClick={() => setOpenServicesDialog(false)}>
              Cancel
            </Button>
          </DialogActions>
        </Dialog>

        {/* Create Bill Dialog */}
        <Dialog
          open={openCreateDialog}
          onClose={() => setOpenCreateDialog(false)}
          fullWidth
          maxWidth="sm"
        >
          <DialogTitle>Create New Bill</DialogTitle>
          <DialogContent>
            {selectedService && (
              <>
                <Box mb={2} mt={2}>
                  <Typography variant="subtitle1">Service Details</Typography>
                  <Typography>
                    <strong>Customer:</strong> {selectedService.customerName}
                  </Typography>
                  <Typography>
                    <strong>Vehicle:</strong> {selectedService.make} {selectedService.model} ({selectedService.year})
                  </Typography>
                  <Typography>
                    <strong>Service Type:</strong> {selectedService.serviceType}
                  </Typography>
                  <Typography>
                    <strong>Description:</strong> {selectedService.description || 'No description provided'}
                  </Typography>
                </Box>
                <Divider sx={{ my: 2 }} />
                <Box mt={2}>
                  <TextField
                    autoFocus
                    margin="dense"
                    id="amount"
                    label="Bill Amount (₹)"
                    type="number"
                    fullWidth
                    variant="outlined"
                    value={billAmount}
                    onChange={(e) => setBillAmount(e.target.value)}
                    inputProps={{ min: 0, step: "0.01" }}
                    helperText="Enter the total amount for this service"
                    required
                  />
                </Box>
              </>
            )}
          </DialogContent>
          <DialogActions>
            <Button onClick={() => setOpenCreateDialog(false)}>Cancel</Button>
            <Button 
              onClick={handleSubmitBill} 
              variant="contained" 
              color="primary"
              disabled={!billAmount || isNaN(parseFloat(billAmount)) || parseFloat(billAmount) <= 0}
            >
              Create Bill
            </Button>
          </DialogActions>
        </Dialog>
      </Container>
    </Layout>
  );
}

export default BillingManagement;

