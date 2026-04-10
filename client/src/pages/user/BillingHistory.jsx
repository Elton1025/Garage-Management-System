import React, { useState, useEffect } from 'react';
import Layout from '../../components/Layout';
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
  Card,
  CardContent,
  Grid,
  TextField,
  InputAdornment,
  MenuItem,
  Select,
  FormControl,
  InputLabel,
  Button,
  Dialog,
  DialogTitle,
  DialogContent,
  DialogActions,
  Divider,
  TablePagination,
  IconButton,
  Tooltip,
} from '@mui/material';
import {
  Search as SearchIcon,
  FilterList as FilterListIcon,
  Receipt as ReceiptIcon,
  KeyboardArrowDown as KeyboardArrowDownIcon,
  KeyboardArrowUp as KeyboardArrowUpIcon,
  Download as DownloadIcon,
  Print as PrintIcon,
} from '@mui/icons-material';
import api from '../../config/api';

const getPaymentStatusColor = (status) => {
  switch (status) {
    case 'pending':
      return 'warning';
    case 'paid':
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

const formatCurrency = (amount) => {
  return new Intl.NumberFormat('en-IN', {
    style: 'currency',
    currency: 'INR',
  }).format(amount);
};

function BillingHistory() {
  const [invoices, setInvoices] = useState([]);
  const [filteredInvoices, setFilteredInvoices] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [searchTerm, setSearchTerm] = useState('');
  const [statusFilter, setStatusFilter] = useState('all');
  const [dateSort, setDateSort] = useState('desc');
  const [page, setPage] = useState(0);
  const [rowsPerPage, setRowsPerPage] = useState(10);
  const [selectedInvoice, setSelectedInvoice] = useState(null);
  const [openDialog, setOpenDialog] = useState(false);
  const [totals, setTotals] = useState({
    total: 0,
    paid: 0,
    pending: 0,
  });

  useEffect(() => {
    fetchInvoices();
  }, []);

  useEffect(() => {
    let filtered = [...invoices];

    if (searchTerm) {
      filtered = filtered.filter(invoice =>
        invoice.invoiceID.toString().includes(searchTerm) ||
        invoice.make.toLowerCase().includes(searchTerm.toLowerCase()) ||
        invoice.model.toLowerCase().includes(searchTerm.toLowerCase()) ||
        invoice.licensePlate.toLowerCase().includes(searchTerm.toLowerCase()) ||
        invoice.serviceType.toLowerCase().includes(searchTerm.toLowerCase())
      );
    }

    if (statusFilter !== 'all') {
      filtered = filtered.filter(invoice => invoice.paymentStatus === statusFilter);
    }

    filtered.sort((a, b) => {
      const dateA = new Date(a.invoiceDate);
      const dateB = new Date(b.invoiceDate);
      return dateSort === 'desc' ? dateB - dateA : dateA - dateB;
    });

    setFilteredInvoices(filtered);

    const calculatedTotals = filtered.reduce((acc, invoice) => {
      acc.total += parseFloat(invoice.totalAmount);
      if (invoice.paymentStatus === 'paid') {
        acc.paid += parseFloat(invoice.totalAmount);
      } else if (invoice.paymentStatus === 'pending') {
        acc.pending += parseFloat(invoice.totalAmount);
      }
      return acc;
    }, { total: 0, paid: 0, pending: 0 });

    setTotals(calculatedTotals);
  }, [invoices, searchTerm, statusFilter, dateSort]);

  const fetchInvoices = async () => {
    try {
      const token = localStorage.getItem('token');
      if (!token) {
        setError('No authentication token found');
        return;
      }

      console.log('Fetching billing data with token:', token);
      
      const response = await api.get('/billing', {
        headers: { Authorization: `Bearer ${token}` }
      });

      console.log('Billing API response:', response);
      
      const invoicesData = response.data;
      console.log('Retrieved invoices:', invoicesData);
      
      if (Array.isArray(invoicesData) && invoicesData.length === 0) {
        console.log('No invoices found for this user');
      }
      
      setInvoices(invoicesData);
      setFilteredInvoices(invoicesData);
    } catch (error) {
      console.error('Error fetching invoices:', error);
      
      // More detailed error information
      if (error.response) {
        console.error('Error response:', error.response.data);
        console.error('Error status:', error.response.status);
        setError(`Error: ${error.response.data?.message || error.response.statusText}`);
      } else if (error.request) {
        console.error('No response received:', error.request);
        setError('No response received from the server. Please check your connection.');
      } else {
        console.error('Error message:', error.message);
        setError(`Error: ${error.message}`);
      }
    } finally {
      setLoading(false);
    }
  };

  const handleChangePage = (event, newPage) => {
    setPage(newPage);
  };

  const handleChangeRowsPerPage = (event) => {
    setRowsPerPage(parseInt(event.target.value, 10));
    setPage(0);
  };

  const handleViewInvoice = (invoice) => {
    setSelectedInvoice(invoice);
    setOpenDialog(true);
  };

  const handleCloseDialog = () => {
    setOpenDialog(false);
  };

  const handleSearchChange = (event) => {
    setSearchTerm(event.target.value);
    setPage(0);
  };

  const handleStatusFilterChange = (event) => {
    setStatusFilter(event.target.value);
    setPage(0);
  };

  const toggleDateSort = () => {
    setDateSort(prev => prev === 'desc' ? 'asc' : 'desc');
    setPage(0);
  };

  if (loading) {
    return (
      <Layout>
        <Box display="flex" justifyContent="center" alignItems="center" minHeight="60vh">
          <CircularProgress />
        </Box>
      </Layout>
    );
  }

  if (error) {
    return (
      <Layout>
        <Container maxWidth="lg" sx={{ mt: 4, mb: 4 }}>
          <Typography color="error" variant="h6">
            {error}
          </Typography>
        </Container>
      </Layout>
    );
  }

  return (
    <Layout>
      <Container maxWidth="lg" sx={{ mt: 4, mb: 4 }}>
        <Typography variant="h4" component="h1" gutterBottom>
          Billing History
        </Typography>

        <Grid container spacing={3} sx={{ mb: 4 }}>
          <Grid item xs={12} sm={4}>
            <Card sx={{ height: '100%' }}>
              <CardContent>
                <Typography color="textSecondary" gutterBottom>
                  Total Billing Amount
                </Typography>
                <Typography variant="h5" component="div">
                  {formatCurrency(totals.total)}
                </Typography>
              </CardContent>
            </Card>
          </Grid>
          <Grid item xs={12} sm={4}>
            <Card sx={{ height: '100%', bgcolor: 'success.light' }}>
              <CardContent>
                <Typography color="textSecondary" gutterBottom>
                  Paid Amount
                </Typography>
                <Typography variant="h5" component="div">
                  {formatCurrency(totals.paid)}
                </Typography>
              </CardContent>
            </Card>
          </Grid>
          <Grid item xs={12} sm={4}>
            <Card sx={{ height: '100%', bgcolor: 'warning.light' }}>
              <CardContent>
                <Typography color="textSecondary" gutterBottom>
                  Pending Amount
                </Typography>
                <Typography variant="h5" component="div">
                  {formatCurrency(totals.pending)}
                </Typography>
              </CardContent>
            </Card>
          </Grid>
        </Grid>

        <Paper sx={{ p: 2, mb: 3 }}>
          <Grid container spacing={2} alignItems="center">
            <Grid item xs={12} sm={6} md={4}>
              <TextField
                fullWidth
                label="Search Invoices"
                value={searchTerm}
                onChange={handleSearchChange}
                InputProps={{
                  startAdornment: (
                    <InputAdornment position="start">
                      <SearchIcon />
                    </InputAdornment>
                  ),
                }}
              />
            </Grid>
            <Grid item xs={12} sm={6} md={4}>
              <FormControl fullWidth>
                <InputLabel id="status-filter-label">Payment Status</InputLabel>
                <Select
                  labelId="status-filter-label"
                  value={statusFilter}
                  onChange={handleStatusFilterChange}
                  label="Payment Status"
                  startAdornment={
                    <InputAdornment position="start">
                      <FilterListIcon />
                    </InputAdornment>
                  }
                >
                  <MenuItem value="all">All Statuses</MenuItem>
                  <MenuItem value="pending">Pending</MenuItem>
                  <MenuItem value="paid">Paid</MenuItem>
                  <MenuItem value="cancelled">Cancelled</MenuItem>
                </Select>
              </FormControl>
            </Grid>
            <Grid item xs={12} sm={6} md={4}>
              <Button 
                variant="outlined" 
                onClick={toggleDateSort}
                startIcon={dateSort === 'desc' ? <KeyboardArrowDownIcon /> : <KeyboardArrowUpIcon />}
                fullWidth
              >
                Date {dateSort === 'desc' ? 'Newest First' : 'Oldest First'}
              </Button>
            </Grid>
          </Grid>
        </Paper>

        {filteredInvoices.length === 0 ? (
          <Paper sx={{ p: 3, textAlign: 'center' }}>
            <Typography variant="h6" color="text.secondary">
              No billing history found
            </Typography>
          </Paper>
        ) : (
          <Paper sx={{ width: '100%', overflow: 'hidden' }}>
            <TableContainer sx={{ maxHeight: 440 }}>
              <Table stickyHeader>
                <TableHead>
                  <TableRow>
                    <TableCell>Invoice #</TableCell>
                    <TableCell>Vehicle</TableCell>
                    <TableCell>Service</TableCell>
                    <TableCell>Service Date</TableCell>
                    <TableCell>Invoice Date</TableCell>
                    <TableCell>Amount</TableCell>
                    <TableCell>Status</TableCell>
                    <TableCell align="center">Actions</TableCell>
                  </TableRow>
                </TableHead>
                <TableBody>
                  {filteredInvoices
                    .slice(page * rowsPerPage, page * rowsPerPage + rowsPerPage)
                    .map((invoice) => (
                      <TableRow key={invoice.invoiceID} hover>
                        <TableCell>#{invoice.invoiceID}</TableCell>
                        <TableCell>
                          {invoice.make} {invoice.model}
                          <br />
                          <Typography variant="caption" color="text.secondary">
                            {invoice.licensePlate}
                          </Typography>
                        </TableCell>
                        <TableCell>
                          {invoice.serviceType}
                          <br />
                          <Typography variant="caption" color="text.secondary">
                            {invoice.description?.length > 30
                              ? `${invoice.description.substring(0, 30)}...`
                              : invoice.description}
                          </Typography>
                        </TableCell>
                        <TableCell>{formatDate(invoice.serviceDate)}</TableCell>
                        <TableCell>{formatDate(invoice.invoiceDate)}</TableCell>
                        <TableCell>{formatCurrency(invoice.totalAmount)}</TableCell>
                        <TableCell>
                          <Chip
                            label={invoice.paymentStatus.charAt(0).toUpperCase() + invoice.paymentStatus.slice(1)}
                            color={getPaymentStatusColor(invoice.paymentStatus)}
                            size="small"
                          />
                        </TableCell>
                        <TableCell align="center">
                          <Tooltip title="View Invoice Details">
                            <IconButton 
                              size="small" 
                              onClick={() => handleViewInvoice(invoice)}
                              color="primary"
                            >
                              <ReceiptIcon />
                            </IconButton>
                          </Tooltip>
                        </TableCell>
                      </TableRow>
                    ))}
                </TableBody>
              </Table>
            </TableContainer>
            <TablePagination
              rowsPerPageOptions={[5, 10, 25, 50]}
              component="div"
              count={filteredInvoices.length}
              rowsPerPage={rowsPerPage}
              page={page}
              onPageChange={handleChangePage}
              onRowsPerPageChange={handleChangeRowsPerPage}
            />
          </Paper>
        )}

        <Dialog
          open={openDialog}
          onClose={handleCloseDialog}
          maxWidth="md"
          fullWidth
        >
          {selectedInvoice && (
            <>
              <DialogTitle sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                <Typography variant="h6">Invoice #{selectedInvoice.invoiceID}</Typography>
                <Box>
                  <Tooltip title="Download Invoice">
                    <IconButton size="small">
                      <DownloadIcon />
                    </IconButton>
                  </Tooltip>
                  <Tooltip title="Print Invoice">
                    <IconButton size="small">
                      <PrintIcon />
                    </IconButton>
                  </Tooltip>
                </Box>
              </DialogTitle>
              <DialogContent>
                <Grid container spacing={2}>
                  <Grid item xs={12}>
                    <Paper sx={{ p: 2, mb: 2 }}>
                      <Typography variant="h6" gutterBottom>Invoice Information</Typography>
                      <Grid container spacing={2}>
                        <Grid item xs={12} sm={6}>
                          <Typography variant="body2" color="text.secondary">Invoice Date</Typography>
                          <Typography variant="body1">{formatDate(selectedInvoice.invoiceDate)}</Typography>
                        </Grid>
                        <Grid item xs={12} sm={6}>
                          <Typography variant="body2" color="text.secondary">Status</Typography>
                          <Chip
                            label={selectedInvoice.paymentStatus.charAt(0).toUpperCase() + selectedInvoice.paymentStatus.slice(1)}
                            color={getPaymentStatusColor(selectedInvoice.paymentStatus)}
                            size="small"
                          />
                        </Grid>
                      </Grid>
                    </Paper>
                  </Grid>

                  <Grid item xs={12} sm={6}>
                    <Paper sx={{ p: 2, height: '100%' }}>
                      <Typography variant="h6" gutterBottom>Vehicle Details</Typography>
                      <Typography variant="body2" color="text.secondary">Vehicle</Typography>
                      <Typography variant="body1">{selectedInvoice.make} {selectedInvoice.model}</Typography>
                      <Typography variant="body2" color="text.secondary" sx={{ mt: 1 }}>License Plate</Typography>
                      <Typography variant="body1">{selectedInvoice.licensePlate}</Typography>
                      {selectedInvoice.VIN && (
                        <>
                          <Typography variant="body2" color="text.secondary" sx={{ mt: 1 }}>VIN</Typography>
                          <Typography variant="body1">{selectedInvoice.VIN}</Typography>
                        </>
                      )}
                    </Paper>
                  </Grid>

                  <Grid item xs={12} sm={6}>
                    <Paper sx={{ p: 2, height: '100%' }}>
                      <Typography variant="h6" gutterBottom>Service Details</Typography>
                      <Typography variant="body2" color="text.secondary">Service Type</Typography>
                      <Typography variant="body1">{selectedInvoice.serviceType}</Typography>
                      <Typography variant="body2" color="text.secondary" sx={{ mt: 1 }}>Description</Typography>
                      <Typography variant="body1">{selectedInvoice.description || 'N/A'}</Typography>
                      <Typography variant="body2" color="text.secondary" sx={{ mt: 1 }}>Service Date</Typography>
                      <Typography variant="body1">{formatDate(selectedInvoice.serviceDate)}</Typography>
                    </Paper>
                  </Grid>

                  <Grid item xs={12}>
                    <Paper sx={{ p: 2 }}>
                      <Typography variant="h6" gutterBottom>Payment Details</Typography>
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
                      {selectedInvoice.paymentStatus === 'pending' && (
                        <Box sx={{ mt: 2, display: 'flex', justifyContent: 'flex-end' }}>
                          <Button variant="contained" color="primary">
                            Pay Now
                          </Button>
                        </Box>
                      )}
                    </Paper>
                  </Grid>
                </Grid>
              </DialogContent>
              <DialogActions>
                <Button onClick={handleCloseDialog}>Close</Button>
              </DialogActions>
            </>
          )}
        </Dialog>
      </Container>
    </Layout>
  );
}

export default BillingHistory;
