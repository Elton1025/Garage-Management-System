const express = require('express');
const router = express.Router();
const db = require('../config/db');
const { adminMiddleware } = require('../middleware/auth.middleware');

// --- Admin Vehicle Routes ---

// GET all vehicles with customer details
router.get('/', adminMiddleware, async (req, res) => {
  try {
    const [vehicles] = await db.query(`
      SELECT v.*, c.firstName, c.lastName, c.email, c.contactNumber
      FROM Vehicle v
      JOIN Customer c ON v.customerID = c.customerID
      ORDER BY v.vehicleID DESC
    `);
    res.json(vehicles);
  } catch (error) {
    console.error('Error fetching vehicles (admin):', error);
    res.status(500).json({ message: 'Error fetching vehicles' });
  }
});

// GET a specific vehicle by ID with customer details
router.get('/:id', adminMiddleware, async (req, res) => {
  const { id } = req.params;
  try {
    const [vehicles] = await db.query(`
      SELECT v.*, c.firstName, c.lastName, c.email, c.contactNumber
      FROM Vehicle v
      JOIN Customer c ON v.customerID = c.customerID
      WHERE v.vehicleID = ?
    `, [id]);
    
    if (vehicles.length === 0) {
      return res.status(404).json({ message: 'Vehicle not found' });
    }
    
    res.json(vehicles[0]);
  } catch (error) {
    console.error(`Error fetching vehicle ID ${id} (admin):`, error);
    res.status(500).json({ message: 'Error fetching vehicle' });
  }
});

// POST add a new vehicle (admin can assign to any customer)
router.post('/', adminMiddleware, async (req, res) => {
  const { customerID, make, model, year, licensePlate, VIN } = req.body;
  
  if (!customerID || !make || !model) {
    return res.status(400).json({ message: 'Customer ID, make, and model are required' });
  }
  
  // Add basic validation for year, licensePlate, VIN if needed
  if (year && (isNaN(parseInt(year)) || year < 1900 || year > new Date().getFullYear() + 1)) {
    return res.status(400).json({ message: 'Invalid year provided.' });
  }
  
  try {
    // Verify customer exists
    const [customers] = await db.query('SELECT customerID FROM Customer WHERE customerID = ?', [customerID]);
    if (customers.length === 0) {
      return res.status(404).json({ message: 'Customer not found' });
    }
    
    const [result] = await db.query(
      'INSERT INTO Vehicle (customerID, make, model, year, licensePlate, VIN) VALUES (?, ?, ?, ?, ?, ?)',
      [customerID, make, model, year, licensePlate, VIN]
    );
    
    const [newVehicle] = await db.query('SELECT * FROM Vehicle WHERE vehicleID = ?', [result.insertId]);
    res.status(201).json(newVehicle[0]);
  } catch (error) {
    console.error('Error adding vehicle (admin):', error);
    if (error.code === 'ER_DUP_ENTRY') {
      if (error.message.includes('VIN')) {
        return res.status(400).json({ message: 'Vehicle with this VIN already exists.' });
      } else if (error.message.includes('licensePlate')) {
        return res.status(400).json({ message: 'Vehicle with this License Plate already exists.' });
      }
      return res.status(400).json({ message: 'Vehicle with this VIN or License Plate already exists.' });
    }
    res.status(500).json({ message: 'Error adding vehicle' });
  }
});

// PUT update a vehicle (admin can update any vehicle)
router.put('/:id', adminMiddleware, async (req, res) => {
  const { id } = req.params;
  const { customerID, make, model, year, licensePlate, VIN } = req.body;
  
  if (!customerID || !make || !model) {
    return res.status(400).json({ message: 'Customer ID, make, and model are required' });
  }
  
  // Add basic validation for year, licensePlate, VIN if needed
  if (year && (isNaN(parseInt(year)) || year < 1900 || year > new Date().getFullYear() + 1)) {
    return res.status(400).json({ message: 'Invalid year provided.' });
  }
  
  try {
    // Verify customer exists
    const [customers] = await db.query('SELECT customerID FROM Customer WHERE customerID = ?', [customerID]);
    if (customers.length === 0) {
      return res.status(404).json({ message: 'Customer not found' });
    }
    
    const [result] = await db.query(
      'UPDATE Vehicle SET customerID = ?, make = ?, model = ?, year = ?, licensePlate = ?, VIN = ? WHERE vehicleID = ?',
      [customerID, make, model, year, licensePlate, VIN, id]
    );
    
    if (result.affectedRows === 0) {
      return res.status(404).json({ message: 'Vehicle not found' });
    }
    
    const [updatedVehicle] = await db.query('SELECT * FROM Vehicle WHERE vehicleID = ?', [id]);
    res.json(updatedVehicle[0]);
  } catch (error) {
    console.error(`Error updating vehicle ID ${id} (admin):`, error);
    if (error.code === 'ER_DUP_ENTRY') {
      if (error.message.includes('VIN')) {
        return res.status(400).json({ message: 'Cannot update: Another vehicle with this VIN already exists.' });
      } else if (error.message.includes('licensePlate')) {
        return res.status(400).json({ message: 'Cannot update: Another vehicle with this License Plate already exists.' });
      }
      return res.status(400).json({ message: 'Cannot update: Another vehicle with this VIN or License Plate already exists.' });
    }
    res.status(500).json({ message: 'Error updating vehicle' });
  }
});

// DELETE a vehicle (admin can delete any vehicle)
router.delete('/:id', adminMiddleware, async (req, res) => {
  const { id } = req.params;
  try {
    // Check for associated services before deleting
    const [services] = await db.query('SELECT serviceID FROM Service WHERE vehicleID = ?', [id]);
    if (services.length > 0) {
      return res.status(400).json({ message: 'Cannot delete vehicle with associated services. Please delete services first.' });
    }
    
    const [result] = await db.query('DELETE FROM Vehicle WHERE vehicleID = ?', [id]);
    
    if (result.affectedRows === 0) {
      return res.status(404).json({ message: 'Vehicle not found' });
    }
    
    res.json({ message: 'Vehicle deleted successfully', vehicleID: id });
  } catch (error) {
    console.error(`Error deleting vehicle ID ${id} (admin):`, error);
    // Handle foreign key constraints if checks are not exhaustive
    if (error.code === 'ER_ROW_IS_REFERENCED_2') {
      return res.status(400).json({ message: 'Cannot delete vehicle. It has associated records (e.g., past services).' });
    }
    res.status(500).json({ message: 'Error deleting vehicle' });
  }
});

module.exports = router;
