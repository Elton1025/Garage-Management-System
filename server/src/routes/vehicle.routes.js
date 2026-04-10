const express = require('express');
const router = express.Router();
const db = require('../config/db');
// Import only authMiddleware for user routes
const { authMiddleware } = require('../middleware/auth.middleware'); 

// --- User Routes ---

// GET all vehicles for the logged-in user
router.get('/', authMiddleware, async (req, res) => { 
  try {
    // User route doesn't need customer details, keep it simple
    const [vehicles] = await db.query(
      'SELECT * FROM Vehicle WHERE customerID = ? ORDER BY vehicleID DESC',
      [req.user.id]
    );
    res.json(vehicles);
  } catch (error) {
    console.error('Error fetching user vehicles:', error);
    res.status(500).json({ message: 'Error fetching vehicles' });
  }
});

// POST add a new vehicle for the logged-in user
router.post('/', authMiddleware, async (req, res) => { 
  const { make, model, year, licensePlate, VIN } = req.body;
  if (!make || !model) {
      return res.status(400).json({ message: 'Make and model are required' });
  }
  // Add basic validation for year, licensePlate, VIN if needed
  if (year && (isNaN(parseInt(year)) || year < 1900 || year > new Date().getFullYear() + 1)) {
    return res.status(400).json({ message: 'Invalid year provided.' });
  }
  // Consider adding regex checks for licensePlate and VIN similar to frontend if strict validation is desired

  try {
    const [result] = await db.query(
      'INSERT INTO Vehicle (customerID, make, model, year, licensePlate, VIN) VALUES (?, ?, ?, ?, ?, ?)',
      [req.user.id, make, model, year, licensePlate, VIN] // Use req.user.id for customerID
    );
    const [newVehicle] = await db.query('SELECT * FROM Vehicle WHERE vehicleID = ?', [result.insertId]);
    res.status(201).json(newVehicle[0]);
  } catch (error) {
    console.error('Error adding vehicle (user):', error);
     if (error.code === 'ER_DUP_ENTRY') {
        // Check which constraint was violated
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

// PUT update a vehicle for the logged-in user
router.put('/:id', authMiddleware, async (req, res) => { 
  const { id } = req.params;
  const { make, model, year, licensePlate, VIN } = req.body;
  if (!make || !model) {
      return res.status(400).json({ message: 'Make and model are required' });
  }
   // Add basic validation for year, licensePlate, VIN if needed
  if (year && (isNaN(parseInt(year)) || year < 1900 || year > new Date().getFullYear() + 1)) {
    return res.status(400).json({ message: 'Invalid year provided.' });
  }
  // Consider adding regex checks for licensePlate and VIN

  try {
    // Ensure the vehicle belongs to the user before updating
    const [result] = await db.query(
      'UPDATE Vehicle SET make = ?, model = ?, year = ?, licensePlate = ?, VIN = ? WHERE vehicleID = ? AND customerID = ?',
      [make, model, year, licensePlate, VIN, id, req.user.id]
    );
    if (result.affectedRows === 0) {
      // Could be not found OR not owned by user
      return res.status(404).json({ message: 'Vehicle not found or you do not have permission to update it' }); 
    }
    const [updatedVehicle] = await db.query('SELECT * FROM Vehicle WHERE vehicleID = ?', [id]);
    res.json(updatedVehicle[0]);
  } catch (error) {
    console.error('Error updating vehicle (user):', error);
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

// DELETE a vehicle for the logged-in user
router.delete('/:id', authMiddleware, async (req, res) => { 
  const { id } = req.params;
  try {
    // Check for associated services before deleting
    const [services] = await db.query('SELECT serviceID FROM Service WHERE vehicleID = ?', [id]);
    if (services.length > 0) {
        return res.status(400).json({ message: 'Cannot delete vehicle with associated services. Please contact support or manage services first.' });
    }

    // Ensure the vehicle belongs to the user before deleting
    const [result] = await db.query('DELETE FROM Vehicle WHERE vehicleID = ? AND customerID = ?', [id, req.user.id]);
    if (result.affectedRows === 0) {
       // Could be not found OR not owned by user
      return res.status(404).json({ message: 'Vehicle not found or you do not have permission to delete it' });
    }
    res.json({ message: 'Vehicle deleted successfully', vehicleID: id });
  } catch (error) {
    console.error('Error deleting vehicle (user):', error);
    // Handle foreign key constraints if checks are not exhaustive
    if (error.code === 'ER_ROW_IS_REFERENCED_2') { // Should be caught by the service check above, but good fallback
        return res.status(400).json({ message: 'Cannot delete vehicle. It has associated records (e.g., past services).' });
    }
    res.status(500).json({ message: 'Error deleting vehicle' });
  }
});


module.exports = router;