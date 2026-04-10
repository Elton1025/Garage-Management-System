const express = require('express');
const router = express.Router();
const db = require('../config/db');
const { adminMiddleware } = require('../middleware/auth.middleware');

// Test endpoint to check if supplier routes are working
router.get('/test', async (req, res) => {
  try {
    res.json({ 
      message: 'Supplier routes are working properly',
      timestamp: new Date().toISOString()
    });
  } catch (error) {
    console.error('Error in test endpoint:', error);
    res.status(500).json({ message: 'Error in test endpoint' });
  }
});

// Get all suppliers
router.get('/', adminMiddleware, async (req, res) => {
  try {
    const [suppliers] = await db.query('SELECT * FROM Supplier ORDER BY supplierName');
    res.json(suppliers);
  } catch (error) {
    console.error('Error fetching suppliers:', error);
    res.status(500).json({ message: 'Error fetching suppliers' });
  }
});

// Get supplier by ID
router.get('/:id', adminMiddleware, async (req, res) => {
  try {
    const [suppliers] = await db.query('SELECT * FROM Supplier WHERE supplierID = ?', [req.params.id]);
    
    if (suppliers.length === 0) {
      return res.status(404).json({ message: 'Supplier not found' });
    }
    
    res.json(suppliers[0]);
  } catch (error) {
    console.error('Error fetching supplier:', error);
    res.status(500).json({ message: 'Error fetching supplier' });
  }
});

// Create new supplier
router.post('/', adminMiddleware, async (req, res) => {
  try {
    const { supplierName, contactInformation, address } = req.body;
    
    // Validate required fields
    if (!supplierName) {
      return res.status(400).json({ message: 'Supplier name is required' });
    }
    
    const [result] = await db.query(
      'INSERT INTO Supplier (supplierName, contactInformation, address) VALUES (?, ?, ?)',
      [supplierName, contactInformation, address]
    );
    
    res.status(201).json({
      supplierID: result.insertId,
      message: 'Supplier created successfully'
    });
  } catch (error) {
    console.error('Error creating supplier:', error);
    res.status(500).json({ message: 'Error creating supplier' });
  }
});

// Update supplier
router.put('/:id', adminMiddleware, async (req, res) => {
  try {
    const { supplierName, contactInformation, address } = req.body;
    
    // Validate required fields
    if (!supplierName) {
      return res.status(400).json({ message: 'Supplier name is required' });
    }
    
    await db.query(
      'UPDATE Supplier SET supplierName = ?, contactInformation = ?, address = ? WHERE supplierID = ?',
      [supplierName, contactInformation, address, req.params.id]
    );
    
    res.json({ message: 'Supplier updated successfully' });
  } catch (error) {
    console.error('Error updating supplier:', error);
    res.status(500).json({ message: 'Error updating supplier' });
  }
});

// Delete supplier
router.delete('/:id', adminMiddleware, async (req, res) => {
  try {
    // Check if supplier is referenced by inventory items
    const [inventoryItems] = await db.query(
      'SELECT COUNT(*) as itemCount FROM Inventory WHERE supplierID = ?', 
      [req.params.id]
    );
    
    if (inventoryItems[0].itemCount > 0) {
      return res.status(400).json({ 
        message: 'Cannot delete supplier as it is referenced by inventory items. Remove these items first or reassign them to another supplier.' 
      });
    }
    
    await db.query('DELETE FROM Supplier WHERE supplierID = ?', [req.params.id]);
    res.json({ message: 'Supplier deleted successfully' });
  } catch (error) {
    console.error('Error deleting supplier:', error);
    res.status(500).json({ message: 'Error deleting supplier' });
  }
});

module.exports = router;