const express = require('express');
const router = express.Router();
const db = require('../config/db');
const { logAuditEvent } = require('../mongo/auditLogger');
// Import both middlewares
const { authMiddleware, adminMiddleware } = require('../middleware/auth.middleware'); 

// --- Admin Routes ---

// GET all services (Admin only)
router.get('/all', adminMiddleware, async (req, res) => {
  try {
    const [services] = await db.query(`
      SELECT 
        s.serviceID,
        s.serviceType,
        s.description,
        s.serviceDate,
        s.serviceStatus,
        s.employeeID,
        v.vehicleID,
        v.make,
        v.model,
        v.licensePlate,
        CONCAT(c.firstName, ' ', c.lastName) as customerName,
        CONCAT(e.firstName, ' ', e.lastName) as employeeName
      FROM Service s
      JOIN Vehicle v ON s.vehicleID = v.vehicleID
      JOIN Customer c ON v.customerID = c.customerID
      LEFT JOIN Employee e ON s.employeeID = e.employeeID
      ORDER BY s.serviceDate DESC
    `);
    res.json(services);
  } catch (error) {
    console.error('Error fetching all services (admin):', error);
    res.status(500).json({ message: 'Error fetching services' });
  }
});

// GET service by ID (Admin only)
router.get('/:id', adminMiddleware, async (req, res) => {
  try {
    const { id } = req.params;
    const [service] = await db.query(`
      SELECT 
        s.serviceID,
        s.serviceType,
        s.description,
        s.serviceDate,
        s.serviceStatus,
        s.employeeID,
        v.vehicleID,
        v.make,
        v.model,
        v.licensePlate,
        v.vin,
        c.customerID,
        CONCAT(c.firstName, ' ', c.lastName) as customerName,
        CONCAT(e.firstName, ' ', e.lastName) as employeeName
      FROM Service s
      JOIN Vehicle v ON s.vehicleID = v.vehicleID
      JOIN Customer c ON v.customerID = c.customerID
      LEFT JOIN Employee e ON s.employeeID = e.employeeID
      WHERE s.serviceID = ?
    `, [id]);
    if (service.length === 0) {
      return res.status(404).json({ message: 'Service not found' });
    }
    res.json(service[0]);
  } catch (error) {
    console.error('Error fetching service (admin):', error);
    res.status(500).json({ message: 'Error fetching service' });
  }
});

// POST create a new service (Admin only)
router.post('/', adminMiddleware, async (req, res) => {
  const { vehicleID, serviceType, description, serviceDate, employeeID, serviceStatus } = req.body;
  if (!vehicleID || !serviceType || !serviceDate) {
      return res.status(400).json({ message: 'VehicleID, service type, and service date are required' });
  }
  try {
    // Check if vehicle exists
    const [vehicle] = await db.query('SELECT vehicleID FROM Vehicle WHERE vehicleID = ?', [vehicleID]);
    if (vehicle.length === 0) {
        return res.status(400).json({ message: 'Invalid vehicleID' });
    }
    // Check if employee exists if provided
    if (employeeID) {
        const [employee] = await db.query('SELECT employeeID FROM Employee WHERE employeeID = ?', [employeeID]);
        if (employee.length === 0) {
            return res.status(400).json({ message: 'Invalid employeeID' });
        }
    }

    const status = serviceStatus || 'pending'; // Default status

    const [result] = await db.query(
      'INSERT INTO Service (vehicleID, serviceType, description, serviceDate, employeeID, serviceStatus) VALUES (?, ?, ?, ?, ?, ?)',
      [vehicleID, serviceType, description, serviceDate, employeeID || null, status]
    );
    const [newService] = await db.query('SELECT * FROM Service WHERE serviceID = ?', [result.insertId]);
    res.status(201).json(newService[0]);
  } catch (error) {
    console.error('Error creating service (admin):', error);
    res.status(500).json({ message: 'Error creating service' });
  }
});

// PUT update a service (Admin only)
router.put('/:id', adminMiddleware, async (req, res) => {
  const { id } = req.params;
  const { vehicleID, serviceType, description, serviceDate, employeeID, serviceStatus } = req.body;
   if (!vehicleID || !serviceType || !serviceDate || !serviceStatus) {
      return res.status(400).json({ message: 'VehicleID, service type, service date, and status are required' });
  }
  try {
     // Check if vehicle exists
    const [vehicle] = await db.query('SELECT vehicleID FROM Vehicle WHERE vehicleID = ?', [vehicleID]);
    if (vehicle.length === 0) {
        return res.status(400).json({ message: 'Invalid vehicleID' });
    }
    // Check if employee exists if provided
    if (employeeID) {
        const [employee] = await db.query('SELECT employeeID FROM Employee WHERE employeeID = ?', [employeeID]);
        if (employee.length === 0) {
            return res.status(400).json({ message: 'Invalid employeeID' });
        }
    }

    const [result] = await db.query(
      'UPDATE Service SET vehicleID = ?, serviceType = ?, description = ?, serviceDate = ?, employeeID = ?, serviceStatus = ? WHERE serviceID = ?',
      [vehicleID, serviceType, description, serviceDate, employeeID || null, serviceStatus, id]
    );
    if (result.affectedRows === 0) {
      return res.status(404).json({ message: 'Service not found' });
    }
    const [updatedService] = await db.query('SELECT * FROM Service WHERE serviceID = ?', [id]);
    res.json(updatedService[0]);
  } catch (error) {
    console.error('Error updating service (admin):', error);
    res.status(500).json({ message: 'Error updating service' });
  }
});

// DELETE a service (Admin only)
router.delete('/:id', adminMiddleware, async (req, res) => {
  const { id } = req.params;
  try {
    // Optional: Check for associated billing/payments before deleting
    const [billing] = await db.query('SELECT invoiceID FROM Billing WHERE serviceID = ?', [id]);
    if (billing.length > 0) {
        return res.status(400).json({ message: 'Cannot delete service with associated billing records. Delete billing first.' });
    }
    // Add check for ServiceParts if that table exists and is relevant
    // const [parts] = await db.query('SELECT servicePartID FROM ServiceParts WHERE serviceID = ?', [id]);
    // if (parts.length > 0) {
    //     return res.status(400).json({ message: 'Cannot delete service with associated parts records.' });
    // }

    const [result] = await db.query('DELETE FROM Service WHERE serviceID = ?', [id]);
    if (result.affectedRows === 0) {
      return res.status(404).json({ message: 'Service not found' });
    }
    res.json({ message: 'Service deleted successfully', serviceID: id });
  } catch (error) {
    console.error('Error deleting service (admin):', error);
     // Handle foreign key constraints if checks are not exhaustive
    if (error.code === 'ER_ROW_IS_REFERENCED_2') {
        return res.status(400).json({ message: 'Cannot delete service. It has associated records (billing, parts, etc.).' });
    }
    res.status(500).json({ message: 'Error deleting service' });
  }
});

// PATCH update service status (Admin only) - Moved from admin.routes.js
router.patch('/:id/status', adminMiddleware, async (req, res) => {
  try {
    const { id } = req.params;
    const { serviceStatus } = req.body;
    
    console.log(`Updating service status for ID ${id} to ${serviceStatus}`);
    
    if (!serviceStatus) {
      return res.status(400).json({ message: 'Service status is required' });
    }
    
    // Optional: Add validation for allowed statuses
    const validStatuses = ['pending', 'confirmed', 'in_progress', 'completed', 'cancelled'];
    if (!validStatuses.includes(serviceStatus)) {
      return res.status(400).json({ message: `Invalid status value. Allowed: ${validStatuses.join(', ')}` });
    }

    const [result] = await db.query(
      'UPDATE Service SET serviceStatus = ? WHERE serviceID = ?',
      [serviceStatus, id]
    );

    if (result.affectedRows === 0) {
      return res.status(404).json({ message: 'Service not found' });
    }

    await logAuditEvent({
      action: 'SERVICE_STATUS_UPDATED',
      actorId: req.user?.id || null,
      actorRole: req.user?.role || null,
      entityType: 'service',
      entityId: Number(id),
      metadata: {
        serviceStatus,
      },
    });
    
    res.json({ 
      message: 'Service status updated successfully',
      serviceID: id,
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

// POST Add a part to a specific service
router.post('/:serviceId/parts', adminMiddleware, async (req, res) => {
    const { serviceId } = req.params;
    const { itemID, quantity, pricePerUnit } = req.body;

    if (!itemID || !quantity || quantity <= 0) {
        return res.status(400).json({ message: 'Item ID and positive quantity are required.' });
    }

    // Use a transaction to ensure atomicity
    const connection = await db.getConnection(); // Use db pool for connection
    try {
        await connection.beginTransaction();

        // Optional: Check current inventory quantity before insert for immediate feedback
        const [inventoryCheck] = await connection.query('SELECT quantity FROM Inventory WHERE itemID = ?', [itemID]);
        if (inventoryCheck.length === 0 || inventoryCheck[0].quantity < quantity) {
            await connection.rollback();
            return res.status(400).json({ message: 'Insufficient stock quantity.' });
        }

        // Insert the part used into ServiceParts
        const [insertResult] = await connection.query(
            'INSERT INTO ServiceParts (serviceID, itemID, quantity, pricePerUnit) VALUES (?, ?, ?, ?)',
            [serviceId, itemID, quantity, pricePerUnit ?? 0] // Use provided price or default to 0
        );

        // REMOVED: Update Inventory quantity - Handled by database trigger 'trg_decrease_inventory_quantity'
        // console.log(`Inventory update for itemID ${itemID} removed from backend, handled by trigger.`);

        // Commit the transaction
        await connection.commit();

        // Fetch the newly added part details to return
        const [newPart] = await connection.query('SELECT * FROM ServiceParts WHERE servicePartID = ?', [insertResult.insertId]);

        res.status(201).json(newPart[0]);

    } catch (error) {
        await connection.rollback(); // Rollback on any error
        console.error('Error adding part to service:', error);
        res.status(500).json({ message: 'Server error adding part to service.' });
    } finally {
        connection.release(); // Always release the connection
    }
});

// --- User Routes ---

// GET all services for the logged-in user
router.get('/', authMiddleware, async (req, res) => {
  try {
    const [services] = await db.query(
      `SELECT s.serviceID, s.serviceType, s.description, s.serviceDate, s.serviceStatus, 
              v.make, v.model, v.licensePlate 
       FROM Service s 
       JOIN Vehicle v ON s.vehicleID = v.vehicleID 
       WHERE v.customerID = ?
       ORDER BY s.serviceDate DESC`,
      [req.user.id]
    );
    res.json(services);
  } catch (error) {
    console.error('Error fetching user services:', error);
    res.status(500).json({ message: 'Error fetching services' });
  }
});

// POST Book a new service (User)
router.post('/book', authMiddleware, async (req, res) => { // Changed path to /book
  const { vehicleID, serviceType, description, serviceDate } = req.body;
  if (!vehicleID || !serviceType || !serviceDate) {
      return res.status(400).json({ message: 'Vehicle, service type, and date are required' });
  }
  try {
    // Check if the vehicle belongs to the user
    const [vehicle] = await db.query(
      'SELECT * FROM Vehicle WHERE vehicleID = ? AND customerID = ?',
      [vehicleID, req.user.id]
    );
    
    if (!vehicle.length) {
      // Return 403 Forbidden or 404 Not Found - 403 might be more accurate if vehicle exists but isn't theirs
      return res.status(403).json({ message: 'Vehicle not found or does not belong to the user' });
    }
    
    // Insert service with explicit 'pending' status
    const [result] = await db.query(
      'INSERT INTO Service (vehicleID, serviceType, description, serviceDate, serviceStatus) VALUES (?, ?, ?, ?, ?)',
      [vehicleID, serviceType, description, serviceDate, 'pending']
    );
    
    // Fetch the newly created service with vehicle details
    const [newService] = await db.query(
      `SELECT s.*, v.make, v.model, v.licensePlate 
       FROM Service s 
       JOIN Vehicle v ON s.vehicleID = v.vehicleID 
       WHERE s.serviceID = ?`,
      [result.insertId]
    );
    
    res.status(201).json(newService[0]);
  } catch (error) {
    console.error('Error booking service (user):', error);
    res.status(500).json({ message: 'Error booking service' });
  }
});

// // Removed: User PUT /:id/status (Users shouldn't update status directly)
// router.put('/:id/status', auth, async (req, res) => { ... });

module.exports = router;