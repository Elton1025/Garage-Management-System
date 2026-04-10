const express = require('express');
const cors = require('cors');
const dotenv = require('dotenv');
const { connectMongo } = require('./mongo/connection');

// Load environment variables
dotenv.config();
connectMongo();

const app = express();

// CORS configuration
app.use(cors({
  origin: 'http://localhost:5173', // Vite's default port
  methods: ['GET', 'POST', 'PUT', 'DELETE', 'PATCH', 'OPTIONS'],
  allowedHeaders: ['Content-Type', 'Authorization'],
  credentials: true
}));

app.use(express.json());
app.use(express.urlencoded({ extended: true }));

// Demo middleware - automatically adds user data to all requests
app.use((req, res, next) => {
  // Set demo user data for all requests
  req.user = { 
    id: 1, 
    role: 'admin',
    email: 'demo@example.com'
  };
  next();
});

// Import routes
const authRoutes = require('./routes/auth.routes');
const customerRoutes = require('./routes/customer.routes');
const vehicleRoutes = require('./routes/vehicle.routes');
const serviceRoutes = require('./routes/service.routes');
const billingRoutes = require('./routes/billing.routes');
const inventoryRoutes = require('./routes/inventory.routes');
const supplierRoutes = require('./routes/supplier.routes');
const employeeRoutes = require('./routes/employee.routes');
const paymentRoutes = require('./routes/payment.routes');

// Mount routes for unrestricted access - both user and admin routes
app.use('/api/auth', authRoutes);
app.use('/api/customers', customerRoutes);
app.use('/api/vehicles', vehicleRoutes);
app.use('/api/services', serviceRoutes);
app.use('/api/billing', billingRoutes);
app.use('/api/inventory', inventoryRoutes);
app.use('/api/suppliers', supplierRoutes);
app.use('/api/employees', employeeRoutes);
app.use('/api/payments', paymentRoutes);

// Mount admin routes directly - fixed to include the admin routes file for dashboard
const adminRoutes = require('./routes/admin.routes');
app.use('/api/admin', adminRoutes);  // This adds the admin dashboard endpoint

// Mount admin-specific route files for the admin interface
const adminVehicleRoutes = require('./routes/admin.vehicle.routes');
app.use('/api/admin/vehicles', adminVehicleRoutes);  // Correctly mount admin vehicle routes

// Also mount other admin routes for the admin interface
app.use('/api/admin/customers', customerRoutes);
app.use('/api/admin/services', serviceRoutes);
app.use('/api/admin/billing', billingRoutes);
app.use('/api/admin/inventory', inventoryRoutes);
app.use('/api/admin/suppliers', supplierRoutes);
app.use('/api/admin/employees', employeeRoutes);
app.use('/api/admin/payments', paymentRoutes);

// Basic welcome route
app.get('/', (req, res) => {
  res.json({ 
    message: 'Welcome to Garage Management System API - Demo Mode',
    note: 'This is running in demonstration mode with no authentication required'
  });
});

// Error handling middleware
app.use((err, req, res, next) => {
  console.error(err.stack);
  res.status(500).json({ message: 'Something went wrong!' });
});

// Start server
const PORT = process.env.PORT || 5000;
app.listen(PORT, () => {
  console.log(`Server is running on port ${PORT} in DEMO MODE (no authentication required)`);
  console.log(`CORS enabled for origin: http://localhost:5173`);
});