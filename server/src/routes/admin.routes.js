const express = require('express');
const router = express.Router();
const pool = require('../config/db');
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const { fetchRecentAuditLogs } = require('../mongo/auditLogger');
const { adminMiddleware } = require('../middleware/auth.middleware'); 

// Get dashboard statistics
router.get('/dashboard', async (req, res) => {
  try {
    // Get total customers
    const [customerResult] = await pool.query('SELECT COUNT(*) as totalCustomers FROM Customer');
    const totalCustomers = customerResult[0].totalCustomers;

    // Get total vehicles
    const [vehicleResult] = await pool.query('SELECT COUNT(*) as totalVehicles FROM Vehicle');
    const totalVehicles = vehicleResult[0].totalVehicles;

    // Get total services
    const [serviceResult] = await pool.query('SELECT COUNT(*) as totalServices FROM Service');
    const totalServices = serviceResult[0].totalServices;

    // Get total revenue - Fixed: changed 'amount' to 'totalAmount' to match schema
    const [revenueResult] = await pool.query('SELECT SUM(totalAmount) as totalRevenue FROM Billing');
    const totalRevenue = revenueResult[0].totalRevenue || 0;

    res.json({
      totalCustomers,
      totalVehicles,
      totalServices,
      totalRevenue
    });
  } catch (error) {
    console.error('Error fetching dashboard stats:', error);
    res.status(500).json({ message: 'Error fetching dashboard statistics' });
  }
});

// Get pending services with vehicle and customer details
router.get('/pending-services', async (req, res) => {
  try {
    const [services] = await pool.query(`
      SELECT 
        s.serviceID,
        s.serviceType,
        s.description,
        s.serviceDate,
        s.serviceStatus,
        v.vehicleID,
        v.make,
        v.model,
        v.year,
        v.vin,
        c.customerID,
        c.firstName,
        c.lastName
      FROM Service s
      JOIN Vehicle v ON s.vehicleID = v.vehicleID
      JOIN Customer c ON v.customerID = c.customerID
      WHERE s.serviceStatus = 'pending'
      ORDER BY s.serviceDate ASC
    `);

    // Transform the data to include nested objects for vehicle and customer
    const transformedServices = services.map(service => ({
      serviceID: service.serviceID,
      serviceType: service.serviceType,
      description: service.description,
      serviceDate: service.serviceDate,
      serviceStatus: service.serviceStatus,
      vehicle: {
        vehicleID: service.vehicleID,
        make: service.make,
        model: service.model,
        year: service.year,
        vin: service.vin
      },
      customer: {
        customerID: service.customerID,
        firstName: service.firstName,
        lastName: service.lastName
      }
    }));

    res.json(transformedServices);
  } catch (error) {
    console.error('Error fetching pending services:', error);
    res.status(500).json({ message: 'Error fetching pending services' });
  }
});

// Get service parts for a specific service
router.get('/services/:serviceId/parts', adminMiddleware, async (req, res) => {
  try {
    const { serviceId } = req.params;
    
    const [serviceParts] = await pool.query(`
      SELECT 
        sp.servicePartID,
        sp.serviceID,
        sp.itemID,
        sp.quantity,
        sp.pricePerUnit,
        (sp.quantity * sp.pricePerUnit) as totalPrice,
        i.itemName,
        i.description
      FROM ServiceParts sp
      JOIN Inventory i ON sp.itemID = i.itemID
      WHERE sp.serviceID = ?
    `, [serviceId]);
    
    res.json(serviceParts);
  } catch (error) {
    console.error('Error fetching service parts:', error);
    res.status(500).json({ 
      message: 'Error fetching service parts',
      error: error.message 
    });
  }
});

// Add parts to a service
router.post('/services/:serviceId/parts', adminMiddleware, async (req, res) => {
  try {
    console.log('Received request to add parts to service:', req.params.serviceId);
    console.log('Request body:', JSON.stringify(req.body));
    
    const { serviceId } = req.params;
    const { items } = req.body;
    
    if (!items || !Array.isArray(items) || items.length === 0) {
      console.log('Invalid request: No items provided or empty array');
      return res.status(400).json({ message: 'Please provide at least one part item' });
    }
    
    // Check if ServiceParts table exists
    try {
      await pool.query('SELECT 1 FROM ServiceParts LIMIT 1');
      console.log('ServiceParts table exists');
    } catch (error) {
      console.error('ServiceParts table does not exist or has an error:', error.message);
      return res.status(500).json({ 
        message: 'ServiceParts table not properly configured. Please run the service_parts_schema.sql script.',
        error: error.message 
      });
    }
    
    // Check if service exists
    const [services] = await pool.query(
      'SELECT * FROM Service WHERE serviceID = ?', 
      [serviceId]
    );
    
    if (services.length === 0) {
      console.log(`Service with ID ${serviceId} not found`);
      return res.status(404).json({ message: 'Service not found' });
    }
    
    console.log('Service found, starting transaction');
    
    // Start transaction
    await pool.query('START TRANSACTION');
    
    try {
      let totalPartsAmount = 0;
      
      // Process each part item
      for (const item of items) {
        console.log('Processing part item:', JSON.stringify(item));
        
        // Validate part data
        if (!item.itemID || !item.quantity || item.quantity <= 0) {
          console.log('Invalid part data:', JSON.stringify(item));
          await pool.query('ROLLBACK');
          return res.status(400).json({ message: 'Each part item must have a valid itemID and positive quantity' });
        }
        
        // Get inventory item details and check availability
        const [inventoryItems] = await pool.query(
          'SELECT * FROM Inventory WHERE itemID = ?',
          [item.itemID]
        );
        
        if (inventoryItems.length === 0) {
          console.log(`Part item with ID ${item.itemID} not found in inventory`);
          await pool.query('ROLLBACK');
          return res.status(404).json({ message: `Part item with ID ${item.itemID} not found` });
        }
        
        const inventoryItem = inventoryItems[0];
        console.log(`Found inventory item: ${inventoryItem.itemName}, quantity: ${inventoryItem.quantity}`);
        
        // Check if enough quantity is available
        if (inventoryItem.quantity < item.quantity) {
          console.log(`Not enough quantity for ${inventoryItem.itemName}. Available: ${inventoryItem.quantity}, Requested: ${item.quantity}`);
          await pool.query('ROLLBACK');
          return res.status(400).json({ 
            message: `Not enough quantity available for ${inventoryItem.itemName}. Available: ${inventoryItem.quantity}, Requested: ${item.quantity}` 
          });
        }
        
        // Add to service parts table
        console.log('Adding to ServiceParts table...');
        await pool.query(
          'INSERT INTO ServiceParts (serviceID, itemID, quantity, pricePerUnit) VALUES (?, ?, ?, ?)',
          [serviceId, item.itemID, item.quantity, inventoryItem.unitPrice]
        );
        
        // Inventory quantity update is now handled by database trigger 'trg_decrease_inventory_quantity'
        // No manual update needed here
        
        // Calculate cost of this part for the bill
        const partCost = item.quantity * inventoryItem.unitPrice;
        totalPartsAmount += partCost;
        console.log(`Added part cost: ${partCost}, running total: ${totalPartsAmount}`);
      }
      
      // Get or create bill for this service
      console.log('Checking for existing bill...');
      const [bills] = await pool.query(
        'SELECT * FROM Billing WHERE serviceID = ?',
        [serviceId]
      );
      
      const today = new Date().toISOString().split('T')[0];
      
      if (bills.length > 0) {
        // Bill exists, update the total amount
        const currentBill = bills[0];
        console.log(`Updating existing bill ${currentBill.invoiceID}, adding ${totalPartsAmount} to total`);
        await pool.query(
          'UPDATE Billing SET totalAmount = totalAmount + ? WHERE invoiceID = ?',
          [totalPartsAmount, currentBill.invoiceID]
        );
      } else {
        // No bill exists, get customer ID from service
        console.log('No bill exists, creating new bill');
        const [serviceDetails] = await pool.query(`
          SELECT v.customerID 
          FROM Service s
          JOIN Vehicle v ON s.vehicleID = v.vehicleID
          WHERE s.serviceID = ?
        `, [serviceId]);
        
        if (serviceDetails.length === 0) {
          console.log('Customer not found for this service');
          await pool.query('ROLLBACK');
          return res.status(500).json({ message: 'Unable to find customer for this service' });
        }
        
        // Create new bill
        console.log(`Creating new bill for customer ${serviceDetails[0].customerID}`);
        await pool.query(
          'INSERT INTO Billing (customerID, serviceID, invoiceDate, totalAmount, paymentStatus) VALUES (?, ?, ?, ?, ?)',
          [serviceDetails[0].customerID, serviceId, today, totalPartsAmount, 'pending']
        );
      }
      
      console.log('Committing transaction');
      await pool.query('COMMIT');
      
      console.log('Parts added successfully');
      res.status(201).json({
        message: 'Parts added to service successfully (inventory updated via database trigger)',
        totalPartsAmount
      });
    } catch (error) {
      console.error('Error in transaction, rolling back:', error);
      await pool.query('ROLLBACK');
      throw error;
    }
  } catch (error) {
    console.error('Error adding parts to service:', error);
    res.status(500).json({ 
      message: 'Error adding parts to service',
      error: error.message 
    });
  }
});

// Update service status
router.patch('/services/:serviceId/status', adminMiddleware, async (req, res) => {
  try {
    const { serviceId } = req.params;
    const { serviceStatus } = req.body;
    
    console.log(`Updating service status for ID ${serviceId} to ${serviceStatus}`);
    
    if (!serviceStatus) {
      return res.status(400).json({ message: 'Service status is required' });
    }
    
    await pool.query(
      'UPDATE Service SET serviceStatus = ? WHERE serviceID = ?',
      [serviceStatus, serviceId]
    );
    
    res.json({ 
      message: 'Service status updated successfully',
      serviceID: serviceId,
      serviceStatus
    });
  } catch (error) {
    console.error('Error updating service status:', error);
    res.status(500).json({ 
      message: 'Error updating service status',
      error: error.message 
    });
  }
});

// Get recent MongoDB activity logs for admin timeline
router.get('/activity-logs', adminMiddleware, async (req, res) => {
  try {
    const { limit } = req.query;
    const logs = await fetchRecentAuditLogs(limit);
    res.json(logs);
  } catch (error) {
    console.error('Error fetching activity logs:', error);
    res.status(500).json({ message: 'Error fetching activity logs' });
  }
});

// Basic test route
router.get('/', (req, res) => {
  res.send('Admin routes base - OK');
});

// Ensure the router is exported
module.exports = router;