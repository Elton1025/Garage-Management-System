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
  Button,
  IconButton,
  CircularProgress,
  Alert,
  Dialog,
  DialogTitle,
  DialogContent,
  DialogActions,
  TextField,
  Tooltip,
} from '@mui/material';
import {
  Add as AddIcon,
  Edit as EditIcon,
  Delete as DeleteIcon,
} from '@mui/icons-material';
import Layout from '../../components/Layout';
import api from '../../config/api';
import { useFormik } from 'formik';
import * as yup from 'yup';

const validationSchema = yup.object({
  firstName: yup.string().required('First name is required'),
  lastName: yup.string(),
  contactNumber: yup.string(),
  role: yup.string().required('Role is required'),
  salary: yup.number().typeError('Salary must be a number').positive('Salary must be positive').nullable(),
});

function EmployeeManagement() {
  const [employees, setEmployees] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [openDialog, setOpenDialog] = useState(false);
  const [editingEmployee, setEditingEmployee] = useState(null); // null for add, employee object for edit
  const [deleteConfirmOpen, setDeleteConfirmOpen] = useState(false);
  const [employeeToDelete, setEmployeeToDelete] = useState(null);

  const fetchEmployees = async () => {
    setLoading(true);
    setError(null);
    try {
      const token = localStorage.getItem('adminToken');
      const response = await api.get('/admin/employees', {
        headers: { Authorization: `Bearer ${token}` },
      });
      setEmployees(response.data);
    } catch (err) {
      console.error('Error fetching employees:', err);
      setError(err.response?.data?.message || 'Failed to fetch employees');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchEmployees();
  }, []);

  const handleOpenDialog = (employee = null) => {
    setEditingEmployee(employee);
    formik.resetForm(); // Reset form errors and touched state
    if (employee) {
      // Set form values for editing
      formik.setValues({
        firstName: employee.firstName || '',
        lastName: employee.lastName || '',
        contactNumber: employee.contactNumber || '',
        role: employee.role || '',
        salary: employee.salary || '',
      });
    } else {
      // Set default values for adding
      formik.setValues({
        firstName: '',
        lastName: '',
        contactNumber: '',
        role: '',
        salary: '',
      });
    }
    setOpenDialog(true);
  };

  const handleCloseDialog = () => {
    setOpenDialog(false);
    setEditingEmployee(null);
    formik.resetForm(); // Also reset on close
  };

  const handleOpenDeleteConfirm = (employee) => {
    setEmployeeToDelete(employee);
    setDeleteConfirmOpen(true);
  };

  const handleCloseDeleteConfirm = () => {
    setEmployeeToDelete(null);
    setDeleteConfirmOpen(false);
  };

  const handleDeleteEmployee = async () => {
    if (!employeeToDelete) return;
    setError(null);
    try {
      const token = localStorage.getItem('adminToken');
      await api.delete(`/admin/employees/${employeeToDelete.employeeID}`, {
        headers: { Authorization: `Bearer ${token}` },
      });
      setEmployees(employees.filter(emp => emp.employeeID !== employeeToDelete.employeeID));
      handleCloseDeleteConfirm();
    } catch (err) {
      console.error('Error deleting employee:', err);
      setError(err.response?.data?.message || 'Failed to delete employee');
      // Keep the dialog open on error to show the message
    }
  };

  const formik = useFormik({
    initialValues: {
      firstName: '',
      lastName: '',
      contactNumber: '',
      role: '',
      salary: '',
    },
    validationSchema: validationSchema,
    onSubmit: async (values, { setSubmitting }) => {
      setError(null); // Clear previous errors
      const token = localStorage.getItem('adminToken');
      const url = editingEmployee
        ? `/admin/employees/${editingEmployee.employeeID}`
        : '/admin/employees';
      const method = editingEmployee ? 'put' : 'post';

      // Ensure salary is null if empty string, otherwise convert to number
      const dataToSend = {
        ...values,
        salary: values.salary === '' ? null : Number(values.salary),
      };

      try {
        const response = await axios[method](url, dataToSend, {
          headers: { Authorization: `Bearer ${token}` },
        });

        if (editingEmployee) {
          // Update existing employee in state
          setEmployees(employees.map(emp => (emp.employeeID === editingEmployee.employeeID ? response.data : emp)));
        } else {
          // Add new employee to state
          setEmployees([response.data, ...employees]);
        }
        handleCloseDialog();
      } catch (err) {
        console.error(`Error ${editingEmployee ? 'updating' : 'adding'} employee:`, err);
        setError(err.response?.data?.message || `Failed to ${editingEmployee ? 'update' : 'add'} employee`);
        // Keep dialog open on error
      } finally {
        setSubmitting(false);
      }
    },
  });

  return (
    <Layout isAdmin>
      <Container maxWidth="lg" sx={{ mt: 4, mb: 4 }}>
        <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', mb: 3 }}>
          <Typography variant="h4" component="h1">
            Employee Management
          </Typography>
          <Button
            variant="contained"
            startIcon={<AddIcon />}
            onClick={() => handleOpenDialog()}
          >
            Add Employee
          </Button>
        </Box>

        {/* Display general errors */}
        {error && !openDialog && !deleteConfirmOpen && (
          <Alert severity="error" sx={{ mb: 2 }} onClose={() => setError(null)}>
            {error}
          </Alert>
        )}

        {loading ? (
          <Box display="flex" justifyContent="center" alignItems="center" minHeight="40vh">
            <CircularProgress />
          </Box>
        ) : employees.length === 0 && !error ? (
          <Alert severity="info">No employees found. Add one to get started.</Alert>
        ) : (
          <TableContainer component={Paper}>
            <Table>
              <TableHead>
                <TableRow>
                  <TableCell>ID</TableCell>
                  <TableCell>First Name</TableCell>
                  <TableCell>Last Name</TableCell>
                  <TableCell>Contact</TableCell>
                  <TableCell>Role</TableCell>
                  <TableCell>Salary</TableCell>
                  <TableCell align="right">Actions</TableCell>
                </TableRow>
              </TableHead>
              <TableBody>
                {employees.map((employee) => (
                  <TableRow key={employee.employeeID}>
                    <TableCell>#{employee.employeeID}</TableCell>
                    <TableCell>{employee.firstName}</TableCell>
                    <TableCell>{employee.lastName || '-'}</TableCell>
                    <TableCell>{employee.contactNumber || '-'}</TableCell>
                    <TableCell>{employee.role}</TableCell>
                    {/* Change currency symbol from $ to ₹ */}
                    <TableCell>{employee.salary ? `₹${Number(employee.salary).toFixed(2)}` : '-'}</TableCell>
                    <TableCell align="right">
                      <Tooltip title="Edit">
                        <IconButton size="small" onClick={() => handleOpenDialog(employee)}>
                          <EditIcon />
                        </IconButton>
                      </Tooltip>
                      <Tooltip title="Delete">
                        <IconButton size="small" color="error" onClick={() => handleOpenDeleteConfirm(employee)}>
                          <DeleteIcon />
                        </IconButton>
                      </Tooltip>
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </TableContainer>
        )}

        {/* Add/Edit Employee Dialog */}
        <Dialog open={openDialog} onClose={handleCloseDialog} maxWidth="sm" fullWidth>
          <DialogTitle>{editingEmployee ? 'Edit Employee' : 'Add New Employee'}</DialogTitle>
          <form onSubmit={formik.handleSubmit}>
            <DialogContent>
              {/* Display errors inside the dialog */}
              {error && openDialog && (
                <Alert severity="error" sx={{ mb: 2 }} onClose={() => setError(null)}>
                  {error}
                </Alert>
              )}
              <TextField
                autoFocus
                margin="dense"
                id="firstName"
                name="firstName"
                label="First Name"
                type="text"
                fullWidth
                variant="outlined"
                value={formik.values.firstName}
                onChange={formik.handleChange}
                onBlur={formik.handleBlur}
                error={formik.touched.firstName && Boolean(formik.errors.firstName)}
                helperText={formik.touched.firstName && formik.errors.firstName}
              />
              <TextField
                margin="dense"
                id="lastName"
                name="lastName"
                label="Last Name"
                type="text"
                fullWidth
                variant="outlined"
                value={formik.values.lastName}
                onChange={formik.handleChange}
                onBlur={formik.handleBlur}
                error={formik.touched.lastName && Boolean(formik.errors.lastName)}
                helperText={formik.touched.lastName && formik.errors.lastName}
              />
              <TextField
                margin="dense"
                id="contactNumber"
                name="contactNumber"
                label="Contact Number"
                type="text"
                fullWidth
                variant="outlined"
                value={formik.values.contactNumber}
                onChange={formik.handleChange}
                onBlur={formik.handleBlur}
                error={formik.touched.contactNumber && Boolean(formik.errors.contactNumber)}
                helperText={formik.touched.contactNumber && formik.errors.contactNumber}
              />
              <TextField
                margin="dense"
                id="role"
                name="role"
                label="Role"
                type="text"
                fullWidth
                variant="outlined"
                value={formik.values.role}
                onChange={formik.handleChange}
                onBlur={formik.handleBlur}
                error={formik.touched.role && Boolean(formik.errors.role)}
                helperText={formik.touched.role && formik.errors.role}
              />
              <TextField
                margin="dense"
                id="salary"
                name="salary"
                label="Salary (Optional)"
                type="number"
                fullWidth
                variant="outlined"
                value={formik.values.salary}
                onChange={formik.handleChange}
                onBlur={formik.handleBlur}
                error={formik.touched.salary && Boolean(formik.errors.salary)}
                helperText={formik.touched.salary && formik.errors.salary}
                InputProps={{
                  // Change currency symbol from $ to ₹
                  startAdornment: <Typography sx={{ mr: 0.5 }}>₹</Typography>,
                }}
              />
            </DialogContent>
            <DialogActions>
              <Button onClick={handleCloseDialog}>Cancel</Button>
              <Button type="submit" variant="contained" disabled={formik.isSubmitting}>
                {formik.isSubmitting ? 'Saving...' : (editingEmployee ? 'Update Employee' : 'Add Employee')}
              </Button>
            </DialogActions>
          </form>
        </Dialog>

        {/* Delete Confirmation Dialog */}
        <Dialog
          open={deleteConfirmOpen}
          onClose={handleCloseDeleteConfirm}
          aria-labelledby="alert-dialog-title"
          aria-describedby="alert-dialog-description"
        >
          <DialogTitle id="alert-dialog-title">Confirm Deletion</DialogTitle>
          <DialogContent>
             {/* Display errors inside the delete dialog */}
             {error && deleteConfirmOpen && (
                <Alert severity="error" sx={{ mb: 2 }} onClose={() => setError(null)}>
                  {error}
                </Alert>
              )}
            <Typography id="alert-dialog-description">
              Are you sure you want to delete employee "{employeeToDelete?.firstName} {employeeToDelete?.lastName}" (ID: {employeeToDelete?.employeeID})?
              This action cannot be undone.
            </Typography>
             {/* Optional: Add warning about assigned services */}
             {error?.includes('assigned to one or more services') && (
                <Alert severity="warning" sx={{ mt: 2 }}>
                    This employee might be assigned to services. Deleting them could cause issues. Consider reassigning services first.
                </Alert>
             )}
          </DialogContent>
          <DialogActions>
            <Button onClick={handleCloseDeleteConfirm}>Cancel</Button>
            <Button onClick={handleDeleteEmployee} color="error" autoFocus>
              Delete
            </Button>
          </DialogActions>
        </Dialog>

      </Container>
    </Layout>
  );
}

export default EmployeeManagement;


