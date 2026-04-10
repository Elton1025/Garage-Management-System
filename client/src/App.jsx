import React from 'react';
import { BrowserRouter as Router, Routes, Route } from 'react-router-dom';
import { ThemeProvider, createTheme } from '@mui/material/styles';
import CssBaseline from '@mui/material/CssBaseline';

// Pages
import LandingPage from './pages/LandingPage';
import Login from './pages/Login';
import Register from './pages/Register';
import UserDashboard from './pages/user/Dashboard';
import VehicleList from './pages/user/VehicleList';
import ServiceHistory from './pages/user/ServiceHistory';
import BillingHistory from './pages/user/BillingHistory';

// Admin Components
import AdminLogin from './pages/admin/Login';
import AdminDashboard from './pages/admin/Dashboard';
import CustomerManagement from './pages/admin/CustomerManagement';
import ServiceManagement from './pages/admin/ServiceManagement';
import InventoryManagement from './pages/admin/InventoryManagement';
import PendingServices from './pages/admin/PendingServices';
import VehicleManagement from './pages/admin/VehicleManagement';
import BillingManagement from './pages/admin/BillingManagement';
import PaymentManagement from './pages/admin/PaymentManagement'; // Re-add PaymentManagement import
import EmployeeManagement from './pages/admin/EmployeeManagement'; // Ensure this import is present and uncommented


// Protected Route
import ProtectedRoute from './components/ProtectedRoute';

// Create theme
const theme = createTheme({
  palette: {
    primary: {
      main: '#1976d2',
      light: '#42a5f5',
      dark: '#1565c0',
    },
    secondary: {
      main: '#9c27b0',
      light: '#ba68c8',
      dark: '#7b1fa2',
    },
    background: {
      default: '#f5f5f5',
      paper: '#ffffff',
    },
  },
  typography: {
    fontFamily: '"Roboto", "Helvetica", "Arial", sans-serif',
    h1: {
      fontWeight: 700,
    },
    h2: {
      fontWeight: 600,
    },
    h3: {
      fontWeight: 600,
    },
    h4: {
      fontWeight: 600,
    },
    h5: {
      fontWeight: 500,
    },
    h6: {
      fontWeight: 500,
    },
  },
  components: {
    MuiButton: {
      styleOverrides: {
        root: {
          borderRadius: 8,
          textTransform: 'none',
          fontWeight: 500,
        },
        contained: {
          boxShadow: 'none',
          '&:hover': {
            boxShadow: '0 2px 8px rgba(0,0,0,0.15)',
          },
        },
      },
    },
    MuiCard: {
      styleOverrides: {
        root: {
          borderRadius: 12,
          boxShadow: '0 2px 12px rgba(0,0,0,0.08)',
        },
      },
    },
    MuiPaper: {
      styleOverrides: {
        root: {
          borderRadius: 12,
        },
      },
    },
  },
});

function App() {
  return (
    <ThemeProvider theme={theme}>
      <CssBaseline />
      <Router>
        <Routes>
          {/* Public Routes */}
          <Route path="/" element={<LandingPage />} />
          <Route path="/login" element={<Login />} />
          <Route path="/register" element={<Register />} />
          <Route path="/admin/login" element={<AdminLogin />} />

          {/* User Protected Routes */}
          <Route element={<ProtectedRoute allowedRoles={['user']} />}>
            <Route path="/user/dashboard" element={<UserDashboard />} />
            <Route path="/user/vehicles" element={<VehicleList />} />
            <Route path="/user/services" element={<ServiceHistory />} />
            <Route path="/user/billing" element={<BillingHistory />} />
          </Route>

          {/* Admin Protected Routes */}
          <Route element={<ProtectedRoute allowedRoles={['admin']} />}>
            <Route path="/admin/dashboard" element={<AdminDashboard />} />
            <Route path="/admin/customers" element={<CustomerManagement />} />
            <Route path="/admin/vehicles" element={<VehicleManagement />} />
            <Route path="/admin/services" element={<ServiceManagement />} />
            <Route path="/admin/employees" element={<EmployeeManagement />} /> {/* Re-add EmployeeManagement route */}
            <Route path="/admin/inventory" element={<InventoryManagement />} />
            <Route path="/admin/billing" element={<BillingManagement />} />
            <Route path="/admin/payments" element={<PaymentManagement />} /> {/* Re-add PaymentManagement route */}
            <Route path="/admin/pending-services" element={<PendingServices />} />
          </Route>

          {/* Catch-all or Not Found Route (optional) */}
          {/* <Route path="*" element={<NotFound />} /> */}
        </Routes>
      </Router>
    </ThemeProvider>
  );
}

export default App;