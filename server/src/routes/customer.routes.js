const express = require('express');
const router = express.Router();
const pool = require('../config/db');
const { logAuditEvent } = require('../mongo/auditLogger');
// Import middlewares - these are now just pass-through functions
const { authMiddleware, adminMiddleware } = require('../middleware/auth.middleware');

// --- User Routes (Define these first so they take precedence) ---

// GET user's own profile 
router.get('/profile', async (req, res) => {
  try {
    // Use the user ID from req object that we set in the global middleware
    const [customer] = await pool.query(
      'SELECT customerID, email, firstName, lastName, contactNumber, address FROM Customer WHERE customerID = ?',
      [req.user.id]
    );

    if (customer.length === 0) {
      return res.status(404).json({ message: 'Customer profile not found' });
    }

    // Get user's vehicles
    const [vehicles] = await pool.query(
      'SELECT vehicleID, make, model, year, licensePlate FROM Vehicle WHERE customerID = ?',
      [req.user.id]
    );

    // Get user's recent services
    const [services] = await pool.query(`
      SELECT s.serviceID, s.serviceType, s.serviceDate, s.serviceStatus
      FROM Service s
      JOIN Vehicle v ON s.vehicleID = v.vehicleID
      WHERE v.customerID = ?
      ORDER BY s.serviceDate DESC
      LIMIT 5
    `, [req.user.id]);

    // Combine all data
    const profile = {
      ...customer[0],
      vehicles,
      recentServices: services
    };

    console.log('Sending user profile data:', profile);
    res.json(profile);
  } catch (error) {
    console.error('Error fetching customer profile:', error);
    res.status(500).json({ message: 'Error fetching profile data' });
  }
});

// PUT update user's own profile
router.put('/profile', async (req, res) => {
  try {
    const { firstName, lastName, contactNumber, address } = req.body;

    if (!firstName || !lastName) {
      return res.status(400).json({ message: 'First name and last name are required' });
    }

    const [result] = await pool.query(
      'UPDATE Customer SET firstName = ?, lastName = ?, contactNumber = ?, address = ? WHERE customerID = ?',
      [firstName, lastName, contactNumber, address, req.user.id]
    );

    if (result.affectedRows === 0) {
      return res.status(404).json({ message: 'Customer profile not found' });
    }

    const [updatedCustomer] = await pool.query(
      'SELECT customerID, email, firstName, lastName, contactNumber, address FROM Customer WHERE customerID = ?',
      [req.user.id]
    );

    res.json({
      message: 'Profile updated successfully',
      profile: updatedCustomer[0]
    });
  } catch (error) {
    console.error('Error updating customer profile:', error);
    res.status(500).json({ message: 'Error updating profile data' });
  }
});

// --- Admin Routes ---

// GET all customers
router.get('/', async (req, res) => {
  try {
    const query = `
      SELECT 
        c.customerID, 
        c.email, 
        c.firstName, 
        c.lastName, 
        c.contactNumber, 
        c.address,
        GROUP_CONCAT(DISTINCT CONCAT(v.make, ' ', v.model) SEPARATOR ', ') AS vehicleNames
      FROM Customer c
      LEFT JOIN Vehicle v ON c.customerID = v.customerID
      GROUP BY c.customerID
      ORDER BY c.customerID DESC
    `;
    const [customers] = await pool.query(query);
    res.json(customers);
  } catch (error) {
    console.error('Error fetching customers:', error);
    res.status(500).json({ message: 'Server error fetching customers' });
  }
});

// GET customer by ID
router.get('/:id', async (req, res) => {
  try {
    const [customer] = await pool.query('SELECT customerID, email, firstName, lastName, contactNumber, address FROM Customer WHERE customerID = ?', [req.params.id]);
    if (customer.length === 0) {
      return res.status(404).json({ message: 'Customer not found' });
    }
    res.json(customer[0]);
  } catch (error) {
    console.error('Error fetching customer:', error);
    res.status(500).json({ message: 'Server error fetching customer' });
  }
});

// POST create a new customer
router.post('/', async (req, res) => {
  try {
    const { email, firstName, lastName, contactNumber, address } = req.body;
    if (!firstName || !email) {
      return res.status(400).json({ message: 'First name and email are required' });
    }

    const [result] = await pool.query(
      'INSERT INTO Customer (email, firstName, lastName, contactNumber, address) VALUES (?, ?, ?, ?, ?)',
      [email, firstName, lastName, contactNumber, address]
    );
    const [newCustomer] = await pool.query('SELECT * FROM Customer WHERE customerID = ?', [result.insertId]);

    await logAuditEvent({
      action: 'CUSTOMER_CREATED',
      actorId: req.user?.id || null,
      actorRole: req.user?.role || null,
      entityType: 'customer',
      entityId: result.insertId,
      metadata: {
        email,
        firstName,
        lastName,
      },
    });

    res.status(201).json(newCustomer[0]);
  } catch (error) {
    console.error('Error creating customer:', error);
    if (error.code === 'ER_DUP_ENTRY') {
      return res.status(400).json({ message: 'Customer with this email already exists.' });
    }
    res.status(500).json({ message: 'Server error creating customer' });
  }
});

// PUT update customer by ID
router.put('/:id', async (req, res) => {
  try {
    const { id } = req.params;
    const { email, firstName, lastName, contactNumber, address } = req.body;
    if (!firstName || !email) {
      return res.status(400).json({ message: 'First name and email are required' });
    }

    const [result] = await pool.query(
      'UPDATE Customer SET email = ?, firstName = ?, lastName = ?, contactNumber = ?, address = ? WHERE customerID = ?',
      [email, firstName, lastName, contactNumber, address, id]
    );

    if (result.affectedRows === 0) {
      return res.status(404).json({ message: 'Customer not found' });
    }
    const [updatedCustomer] = await pool.query('SELECT * FROM Customer WHERE customerID = ?', [id]);

    await logAuditEvent({
      action: 'CUSTOMER_UPDATED',
      actorId: req.user?.id || null,
      actorRole: req.user?.role || null,
      entityType: 'customer',
      entityId: Number(id),
      metadata: {
        email,
        firstName,
        lastName,
      },
    });

    res.json(updatedCustomer[0]);
  } catch (error) {
    console.error('Error updating customer:', error);
    if (error.code === 'ER_DUP_ENTRY') {
      return res.status(400).json({ message: 'Cannot update: Another customer with this email already exists.' });
    }
    res.status(500).json({ message: 'Server error updating customer' });
  }
});

// DELETE customer by ID
router.delete('/:id', async (req, res) => {
  try {
    const { id } = req.params;
    const [vehicles] = await pool.query('SELECT vehicleID FROM Vehicle WHERE customerID = ?', [id]);
    if (vehicles.length > 0) {
      return res.status(400).json({ message: 'Cannot delete customer with associated vehicles. Delete vehicles first.' });
    }

    const [result] = await pool.query('DELETE FROM Customer WHERE customerID = ?', [id]);

    if (result.affectedRows === 0) {
      return res.status(404).json({ message: 'Customer not found' });
    }

    await logAuditEvent({
      action: 'CUSTOMER_DELETED',
      actorId: req.user?.id || null,
      actorRole: req.user?.role || null,
      entityType: 'customer',
      entityId: Number(id),
      metadata: {
        deletedBy: req.user?.email || req.user?.username || 'unknown',
      },
    });

    res.status(200).json({ message: 'Customer deleted successfully', customerID: id });
  } catch (error) {
    console.error('Error deleting customer:', error);
    if (error.code === 'ER_ROW_IS_REFERENCED_2') {
      return res.status(400).json({ message: 'Cannot delete customer. They have associated records (vehicles, services, etc.).' });
    }
    res.status(500).json({ message: 'Server error deleting customer' });
  }
});

module.exports = router;