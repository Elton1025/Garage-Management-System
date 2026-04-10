const express = require('express');
const router = express.Router();
const db = require('../config/db');
const { adminMiddleware } = require('../middleware/auth.middleware');

// Get all inventory items
router.get('/', adminMiddleware, async (req, res) => {
  try {
    const [items] = await db.query(`
      SELECT i.*, s.supplierName 
      FROM Inventory i 
      LEFT JOIN Supplier s ON i.supplierID = s.supplierID
      ORDER BY i.itemName
    `);
    res.json(items);
  } catch (error) {
    console.error('Error fetching inventory items:', error);
    res.status(500).json({ message: 'Error fetching inventory items' });
  }
});

// Get inventory item by ID
router.get('/:id', adminMiddleware, async (req, res) => {
  try {
    const [items] = await db.query(`
      SELECT i.*, s.supplierName 
      FROM Inventory i 
      LEFT JOIN Supplier s ON i.supplierID = s.supplierID
      WHERE i.itemID = ?
    `, [req.params.id]);
    
    if (items.length === 0) {
      return res.status(404).json({ message: 'Inventory item not found' });
    }
    
    res.json(items[0]);
  } catch (error) {
    console.error('Error fetching inventory item:', error);
    res.status(500).json({ message: 'Error fetching inventory item' });
  }
});

// Create new inventory item
router.post('/', adminMiddleware, async (req, res) => {
  try {
    const { itemName, description, quantity, unitPrice, supplierID } = req.body;
    
    // Validate required fields
    if (!itemName || quantity === undefined || unitPrice === undefined) {
      return res.status(400).json({ message: 'Item name, quantity, and unit price are required' });
    }

    // Validate data types
    if (isNaN(parseInt(quantity)) || isNaN(parseFloat(unitPrice))) {
      return res.status(400).json({ message: 'Quantity must be an integer and unit price must be a number' });
    }

    // If supplierID is provided, check if it exists
    if (supplierID) {
      const [suppliers] = await db.query('SELECT supplierID FROM Supplier WHERE supplierID = ?', [supplierID]);
      if (suppliers.length === 0) {
        return res.status(400).json({ message: 'Selected supplier does not exist' });
      }
    }
    
    const [result] = await db.query(
      'INSERT INTO Inventory (itemName, description, quantity, unitPrice, supplierID) VALUES (?, ?, ?, ?, ?)',
      [itemName, description, parseInt(quantity), parseFloat(unitPrice), supplierID || null]
    );
    
    res.status(201).json({
      itemID: result.insertId,
      message: 'Inventory item created successfully'
    });
  } catch (error) {
    console.error('Error creating inventory item:', error);
    res.status(500).json({ message: 'Error creating inventory item' });
  }
});

// Update inventory item
router.put('/:id', adminMiddleware, async (req, res) => {
  try {
    const { itemName, description, quantity, unitPrice, supplierID } = req.body;
    
    // Validate required fields
    if (!itemName || quantity === undefined || unitPrice === undefined) {
      return res.status(400).json({ message: 'Item name, quantity, and unit price are required' });
    }

    // Validate data types
    if (isNaN(parseInt(quantity)) || isNaN(parseFloat(unitPrice))) {
      return res.status(400).json({ message: 'Quantity must be an integer and unit price must be a number' });
    }

    // If supplierID is provided, check if it exists
    if (supplierID) {
      const [suppliers] = await db.query('SELECT supplierID FROM Supplier WHERE supplierID = ?', [supplierID]);
      if (suppliers.length === 0) {
        return res.status(400).json({ message: 'Selected supplier does not exist' });
      }
    }
    
    await db.query(
      'UPDATE Inventory SET itemName = ?, description = ?, quantity = ?, unitPrice = ?, supplierID = ? WHERE itemID = ?',
      [itemName, description, parseInt(quantity), parseFloat(unitPrice), supplierID || null, req.params.id]
    );
    
    res.json({ message: 'Inventory item updated successfully' });
  } catch (error) {
    console.error('Error updating inventory item:', error);
    res.status(500).json({ message: 'Error updating inventory item' });
  }
});

// Delete inventory item
router.delete('/:id', adminMiddleware, async (req, res) => {
  try {
    await db.query('DELETE FROM Inventory WHERE itemID = ?', [req.params.id]);
    res.json({ message: 'Inventory item deleted successfully' });
  } catch (error) {
    console.error('Error deleting inventory item:', error);
    res.status(500).json({ message: 'Error deleting inventory item' });
  }
});

// Update inventory item quantity
router.patch('/:id/quantity', adminMiddleware, async (req, res) => {
  try {
    const { quantityChange } = req.body;
    
    if (quantityChange === undefined || isNaN(parseInt(quantityChange))) {
      return res.status(400).json({ message: 'Valid quantity change is required' });
    }
    
    // Get current quantity
    const [items] = await db.query('SELECT quantity FROM Inventory WHERE itemID = ?', [req.params.id]);
    
    if (items.length === 0) {
      return res.status(404).json({ message: 'Inventory item not found' });
    }
    
    const newQuantity = items[0].quantity + parseInt(quantityChange);
    
    // Ensure quantity doesn't go below 0
    if (newQuantity < 0) {
      return res.status(400).json({ message: 'Insufficient quantity in inventory' });
    }
    
    await db.query(
      'UPDATE Inventory SET quantity = ? WHERE itemID = ?',
      [newQuantity, req.params.id]
    );
    
    res.json({ 
      message: 'Inventory quantity updated successfully',
      newQuantity: newQuantity
    });
  } catch (error) {
    console.error('Error updating inventory quantity:', error);
    res.status(500).json({ message: 'Error updating inventory quantity' });
  }
});

module.exports = router;