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
  Button,
  Dialog,
  DialogTitle,
  DialogContent,
  DialogActions,
  TextField,
  Divider,
  FormControl,
  InputLabel,
  MenuItem,
  Select,
} from '@mui/material';
import {
  Payment as PaymentIcon,
  CreditCard as CreditCardIcon,
  Receipt as ReceiptIcon,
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

const getPaymentStatusColor = (status) => {  switch (status?.toLowerCase()) {
    case 'paid':
      return 'success';
    case 'partially_paid':
      return 'info';
    case 'pending':
      return 'warning';
    case 'overdue':
      return 'error';
    default:
      return 'default';
  }
};

function PaymentManagement() {
  const [invoices, setInvoices] = useState([]);
  const [payments, setPayments] = useState([]);
  const [loading, setLoading] = useState(true);
  const [paymentsLoading, setPaymentsLoading] = useState(true);
  const [error, setError] = useState(null);
  const [openPaymentDialog, setOpenPaymentDialog] = useState(false);
  const [selectedInvoice, setSelectedInvoice] = useState(null);
  const [formData, setFormData] = useState({
    amount: '',
    paymentMethod: 'cash',
    paymentDate: new Date().toISOString().split('T')[0],
  });

  useEffect(() => {
    fetchInvoices();
    fetchPayments();
  }, []);

  const fetchInvoices = async () => {
    try {
      setLoading(true);
      const token = localStorage.getItem('adminToken');
      if (!token) {
        setError('No authentication token found');
        return;
      }      // Get all non-paid invoices
      const response = await api.get('/admin/billing/all', {
        headers: { Authorization: `Bearer ${token}` }
      });      // Filter to show only pending and overdue invoices
      const pendingInvoices = response.data.filter(invoice => 
        ['pending', 'overdue'].includes(invoice.paymentStatus.toLowerCase())
      );
      setInvoices(pendingInvoices);
      setInvoices(response.data);
    } catch (error) {
      console.error('Error fetching pending invoices:', error);
      setError(error.response?.data?.message || 'Error fetching pending invoices');
    } finally {
      setLoading(false);
    }
  };

  const fetchPayments = async () => {
    try {
      setPaymentsLoading(true);
      const token = localStorage.getItem('adminToken');
      if (!token) {
        setError('No authentication token found');
        return;
      }

      const response = await api.get('/admin/payments', {
        headers: { Authorization: `Bearer ${token}` }
      });
      setPayments(response.data);
    } catch (error) {
      console.error('Error fetching payments:', error);
      // Don't set main error to avoid blocking the UI when only payment history fails
    } finally {
      setPaymentsLoading(false);
    }
  };

  const handleOpenPaymentDialog = (invoice) => {
    setSelectedInvoice(invoice);
    setFormData({
      amount: invoice.totalAmount,
      paymentMethod: 'cash',
      paymentDate: new Date().toISOString().split('T')[0],
    });
    setOpenPaymentDialog(true);
  };

  const handleClosePaymentDialog = () => {
    setOpenPaymentDialog(false);
    setSelectedInvoice(null);
  };

  const handleChange = (e) => {
    setFormData({
      ...formData,
      [e.target.name]: e.target.value,
    });
  };

  const handleSubmitPayment = async (e) => {
    e.preventDefault();

    // Check if the invoice is already paid
    if (selectedInvoice && selectedInvoice.paymentStatus.toLowerCase() === 'paid') {
      alert('This invoice has already been paid in full.');
      handleClosePaymentDialog(); // Close the dialog
      return;
    }

    if (!formData.amount || parseFloat(formData.amount) <= 0) {
      alert('Please enter a valid payment amount');
      return;
    }

    try {
      const token = localStorage.getItem('adminToken');
      const response = await api.post(
        '/admin/payments',
        {
          invoiceID: selectedInvoice.invoiceID,
          paymentAmount: parseFloat(formData.amount),
          paymentMethod: formData.paymentMethod,
          paymentDate: formData.paymentDate,
        },
        { headers: { Authorization: `Bearer ${token}` } }
      );
      
      // Close dialog and refresh data
      handleClosePaymentDialog();
      
      // Refresh both payments and invoices to ensure UI is in sync
      await Promise.all([
        fetchInvoices(),
        fetchPayments()
      ]);
      
      // Show success message with updated payment status
      alert(`Payment recorded successfully! Invoice status: ${response.data.newPaymentStatus}`);
    } catch (error) {
      console.error('Error recording payment:', error);
      alert(error.response?.data?.message || 'Error recording payment');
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
        <Typography variant="h4" component="h1" gutterBottom>
          Payment Management
        </Typography>
        
        {/* Pending Invoices Section */}
        <Box mb={6}>
          <Typography variant="h5" gutterBottom mt={4}>
            Pending Invoices
          </Typography>
          
          {invoices.length === 0 ? (
            <Alert severity="info">No pending invoices found.</Alert>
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
                    <TableCell>Status</TableCell>
                    <TableCell>Actions</TableCell>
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
                      <TableCell>
                        <Button
                          variant="contained"
                          color="primary"
                          size="small"
                          startIcon={<PaymentIcon />}
                          onClick={() => handleOpenPaymentDialog(invoice)}
                          disabled={invoice.paymentStatus.toLowerCase() === 'paid'} // Disable if paid
                        >
                          {invoice.paymentStatus.toLowerCase() === 'paid' ? 'Paid' : 'Record Payment'}
                        </Button>
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </TableContainer>
          )}
        </Box>

        {/* Payment History Section */}
        <Box>
          <Typography variant="h5" gutterBottom mt={4}>
            Payment History
          </Typography>
          
          {paymentsLoading ? (
            <Box display="flex" justifyContent="center" p={3}>
              <CircularProgress size={30} />
            </Box>
          ) : payments.length === 0 ? (
            <Alert severity="info">No payment records found.</Alert>
          ) : (
            <TableContainer component={Paper}>
              <Table>
                <TableHead>
                  <TableRow>
                    <TableCell>Payment ID</TableCell>
                    <TableCell>Invoice ID</TableCell>
                    <TableCell>Customer</TableCell>
                    <TableCell>Payment Date</TableCell>
                    <TableCell>Amount</TableCell>
                    <TableCell>Method</TableCell>
                  </TableRow>
                </TableHead>
                <TableBody>
                  {payments.map((payment) => (
                    <TableRow key={payment.paymentID}>
                      <TableCell>#{payment.paymentID}</TableCell>
                      <TableCell>#{payment.invoiceID}</TableCell>
                      <TableCell>{payment.customerName}</TableCell>
                      <TableCell>{formatDate(payment.paymentDate)}</TableCell>
                      <TableCell>{formatCurrency(payment.paymentAmount)}</TableCell>
                      <TableCell>
                        <Chip
                          icon={payment.paymentMethod === 'credit_card' ? <CreditCardIcon /> : <ReceiptIcon />}
                          label={payment.paymentMethod.replace('_', ' ')}
                          size="small"
                        />
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </TableContainer>
          )}
        </Box>

        {/* Record Payment Dialog */}
        <Dialog
          open={openPaymentDialog}
          onClose={handleClosePaymentDialog}
          fullWidth
          maxWidth="sm"
        >
          <DialogTitle>Record Payment</DialogTitle>
          <form onSubmit={handleSubmitPayment}>
            <DialogContent>
              {selectedInvoice && (
                <>
                  <Box mb={2}>
                    <Typography variant="subtitle1">Invoice Details</Typography>
                    <Typography>
                      <strong>Invoice #:</strong> {selectedInvoice.invoiceID}
                    </Typography>
                    <Typography>
                      <strong>Customer:</strong> {selectedInvoice.customerName}
                    </Typography>
                    <Typography>
                      <strong>Service:</strong> {selectedInvoice.serviceDescription}
                    </Typography>
                    <Typography>
                      <strong>Total Amount:</strong> {formatCurrency(selectedInvoice.totalAmount)}
                    </Typography>
                  </Box>
                  <Divider sx={{ my: 2 }} />
                  <Box mt={2}>
                    <TextField
                      margin="dense"
                      id="amount"
                      name="amount"
                      label="Payment Amount (₹)"
                      type="number"
                      fullWidth
                      variant="outlined"
                      value={formData.amount}
                      onChange={handleChange}
                      inputProps={{ min: 0, step: "0.01" }}
                      required
                      sx={{ mb: 2 }}
                    />
                    <FormControl fullWidth margin="dense" sx={{ mb: 2 }}>
                      <InputLabel id="payment-method-label">Payment Method</InputLabel>
                      <Select
                        labelId="payment-method-label"
                        id="paymentMethod"
                        name="paymentMethod"
                        value={formData.paymentMethod}
                        onChange={handleChange}
                        label="Payment Method"
                        required
                      >
                        <MenuItem value="cash">Cash</MenuItem>
                        <MenuItem value="credit_card">Credit Card</MenuItem>
                        <MenuItem value="debit_card">Debit Card</MenuItem>
                        <MenuItem value="upi">UPI</MenuItem>
                        <MenuItem value="net_banking">Net Banking</MenuItem>
                        <MenuItem value="cheque">Cheque</MenuItem>
                      </Select>
                    </FormControl>
                    <TextField
                      margin="dense"
                      id="paymentDate"
                      name="paymentDate"
                      label="Payment Date"
                      type="date"
                      fullWidth
                      variant="outlined"
                      value={formData.paymentDate}
                      onChange={handleChange}
                      InputLabelProps={{ shrink: true }}
                      required
                    />
                  </Box>
                </>
              )}
            </DialogContent>
            <DialogActions>
              <Button onClick={handleClosePaymentDialog}>Cancel</Button>
              <Button 
                type="submit"
                variant="contained" 
                color="primary"
                disabled={!formData.amount || parseFloat(formData.amount) <= 0}
              >
                Record Payment
              </Button>
            </DialogActions>
          </form>
        </Dialog>
      </Container>
    </Layout>
  );
}

export default PaymentManagement;
