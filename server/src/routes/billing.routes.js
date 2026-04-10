const express = require('express');
const router = express.Router();
const db = require('../config/db');
const { logAuditEvent } = require('../mongo/auditLogger');
const { authMiddleware, adminMiddleware } = require('../middleware/auth.middleware');

// --- User Routes ---

// GET all invoices for a logged-in user
router.get('/', authMiddleware, async (req, res) => {
  try {
    console.log('User in request:', req.user); // Debug log to see user object structure
    
    // Use req.user.id instead of req.user.userID to match the JWT token structure
    const userId = req.user.id;
    
    const [invoices] = await db.query(
      `SELECT b.*, s.serviceType, s.description, s.serviceDate, v.make, v.model, v.licensePlate
       FROM Billing b
       JOIN Service s ON b.serviceID = s.serviceID
       JOIN Vehicle v ON s.vehicleID = v.vehicleID
       WHERE b.customerID = ?
       ORDER BY b.invoiceDate DESC`,
      [userId]
    );
    
    console.log(`Found ${invoices.length} invoices for user ID ${userId}`);
    res.json(invoices);
  } catch (error) {
    console.error('Error fetching invoices:', error);
    res.status(500).json({ message: 'Error fetching invoices' });
  }
});

// --- Admin Routes ---

// GET all invoices (admin only)
router.get('/all', adminMiddleware, async (req, res) => {
  try {
    const [invoices] = await db.query(
      `SELECT 
         b.invoiceID, 
         b.invoiceDate, 
         b.totalAmount, 
         b.paymentStatus, 
         s.serviceType, 
         v.make, 
         v.model, 
         CONCAT(c.firstName, ' ', c.lastName) as customerName
       FROM Billing b
       JOIN Service s ON b.serviceID = s.serviceID
       JOIN Vehicle v ON s.vehicleID = v.vehicleID
       JOIN Customer c ON b.customerID = c.customerID
       ORDER BY b.invoiceDate DESC`
    );
    res.json(invoices);
  } catch (error) {
    console.error('Error fetching all invoices:', error);
    res.status(500).json({ message: 'Error fetching invoices' });
  }
});

// GET services completed but not yet billed (Admin only)
router.get('/pending-services-for-billing', adminMiddleware, async (req, res) => {
  try {
    const [services] = await db.query(`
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
        v.licensePlate,
        c.customerID,
        CONCAT(c.firstName, ' ', c.lastName) as customerName
      FROM Service s
      JOIN Vehicle v ON s.vehicleID = v.vehicleID
      JOIN Customer c ON v.customerID = c.customerID
      LEFT JOIN Billing b ON s.serviceID = b.serviceID
      WHERE s.serviceStatus = 'completed' AND b.invoiceID IS NULL
      ORDER BY s.serviceDate ASC
    `);
    res.json(services);
  } catch (error) {
    console.error('Error fetching pending services for billing:', error);
    res.status(500).json({ message: 'Error fetching services ready for billing' });
  }
});

// GET pending invoices (admin only)
router.get('/pending', adminMiddleware, async (req, res) => {
  try {
    const [pendingInvoices] = await db.query(
      `SELECT
         b.invoiceID,
         b.invoiceDate,
         b.totalAmount,
         b.paymentStatus,
         s.serviceType,
         v.make,
         v.model,
         v.licensePlate,
         CONCAT(c.firstName, ' ', c.lastName) as customerName,
         c.customerID
       FROM Billing b
       JOIN Service s ON b.serviceID = s.serviceID
       JOIN Vehicle v ON s.vehicleID = v.vehicleID
       JOIN Customer c ON b.customerID = c.customerID
       WHERE b.paymentStatus = 'Pending'
       ORDER BY b.invoiceDate DESC`
    );
    console.log(`Found ${pendingInvoices.length} pending invoices`);
    res.json(pendingInvoices);
  } catch (error) {
    console.error('Error fetching pending invoices:', error);
    res.status(500).json({ message: 'Error fetching pending invoices' });
  }
});

// GET invoice by ID (admin only)
router.get('/:id', adminMiddleware, async (req, res) => {
  try {
    const { id } = req.params;
    const [invoice] = await db.query(
      `SELECT 
         b.*, 
         s.serviceType, 
         s.description as serviceDescription,
         s.serviceDate,
         v.make, 
         v.model, 
         v.licensePlate,
         CONCAT(c.firstName, ' ', c.lastName) as customerName,
         c.customerID,
         c.email as customerEmail
       FROM Billing b
       LEFT JOIN Service s ON b.serviceID = s.serviceID
       LEFT JOIN Vehicle v ON s.vehicleID = v.vehicleID
       LEFT JOIN Customer c ON b.customerID = c.customerID
       WHERE b.invoiceID = ?`,
      [id]
    );
    if (invoice.length === 0) {
      return res.status(404).json({ message: 'Invoice not found' });
    }
    res.json(invoice[0]);
  } catch (error) {
    console.error('Error fetching invoice by ID (admin):', error);
    res.status(500).json({ message: 'Error fetching invoice' });
  }
});

// POST Create a new invoice (admin only)
router.post('/create', adminMiddleware, async (req, res) => {
  try {
    const { serviceID, totalAmount, customerID } = req.body;
    const invoiceDate = new Date().toISOString().split('T')[0]; // Use current date

    // Validate required fields
    if (!serviceID || !totalAmount) {
      return res.status(400).json({ message: 'Service ID and total amount are required' });
    }
    if (totalAmount <= 0) {
      return res.status(400).json({ message: 'Total amount must be greater than 0' });
    }

    // Validate customer ID if provided
    if (customerID) {
      const [customer] = await db.query('SELECT customerID FROM Customer WHERE customerID = ?', [customerID]);
      if (customer.length === 0) {
        return res.status(400).json({ message: 'Invalid customer ID' });
      }
    }

    // Start transaction
    await db.query('START TRANSACTION');

    try {
      // 1. Get customer ID from the service
      const [serviceDetails] = await db.query(
        `SELECT v.customerID, s.serviceStatus 
         FROM Service s 
         JOIN Vehicle v ON s.vehicleID = v.vehicleID 
         WHERE s.serviceID = ?`,
        [serviceID]
      );

      if (serviceDetails.length === 0) {
        await db.query('ROLLBACK');
        return res.status(404).json({ message: 'Service not found' });
      }
      
      const customerID = serviceDetails[0].customerID;
      const currentServiceStatus = serviceDetails[0].serviceStatus;

      // Optional: Check if service is already billed
      const [existingBill] = await db.query('SELECT invoiceID FROM Billing WHERE serviceID = ?', [serviceID]);
      if (existingBill.length > 0) {
          await db.query('ROLLBACK');
          return res.status(400).json({ message: 'Service has already been billed' });
      }

      // 2. Create the invoice
      const [result] = await db.query(
        'INSERT INTO Billing (customerID, serviceID, invoiceDate, totalAmount, paymentStatus) VALUES (?, ?, ?, ?, ?)',
        [customerID, serviceID, invoiceDate, totalAmount, 'pending']
      );
        // 3. Get service parts if any exist
      const [serviceParts] = await db.query(
        `SELECT sp.*, i.itemName, i.unitPrice
         FROM ServiceParts sp
         JOIN Inventory i ON sp.itemID = i.itemID
         WHERE sp.serviceID = ?`,
        [serviceID]
      );

      // 4. Update service status to 'billed'
      await db.query('UPDATE Service SET serviceStatus = ? WHERE serviceID = ?', ['billed', serviceID]);

      // Commit transaction
      await db.query('COMMIT');

      await logAuditEvent({
        action: 'INVOICE_CREATED',
        actorId: req.user?.id || null,
        actorRole: req.user?.role || null,
        entityType: 'billing',
        entityId: result.insertId,
        metadata: {
          serviceID: Number(serviceID),
          customerID: Number(customerID),
          totalAmount: Number(totalAmount),
        },
      });

      res.status(201).json({
        invoiceID: result.insertId,
        message: 'Invoice created successfully',
        serviceParts: serviceParts,
        serviceStatus: 'billed'
      });

    } catch (transactionError) {
      await db.query('ROLLBACK');
      console.error('Error during invoice creation transaction:', transactionError);
      res.status(500).json({ message: 'Error processing invoice creation' });
    }
  } catch (error) {
    console.error('Error creating invoice:', error);
    res.status(500).json({ message: 'Error creating invoice' });
  }
});

// PUT Update an existing invoice (admin only)
router.put('/:id', adminMiddleware, async (req, res) => {
  try {
    const { id } = req.params;
    // Allow updating relevant fields like totalAmount, paymentStatus, maybe serviceID/customerID if necessary
    const { customerID, serviceID, invoiceDate, totalAmount, paymentStatus } = req.body;

    // Basic validation
    if (!customerID || !serviceID || !invoiceDate || totalAmount === undefined || !paymentStatus) {
      return res.status(400).json({ message: 'CustomerID, ServiceID, InvoiceDate, TotalAmount, and PaymentStatus are required' });
    }
    if (totalAmount < 0) {
      return res.status(400).json({ message: 'Total amount cannot be negative' });
    }
    const validStatuses = ['pending', 'paid', 'cancelled'];
    if (!validStatuses.includes(paymentStatus)) {
      return res.status(400).json({ message: 'Invalid payment status' });
    }

    // Check if related entities exist
    const [customer] = await db.query('SELECT customerID FROM Customer WHERE customerID = ?', [customerID]);
    if (customer.length === 0) return res.status(400).json({ message: 'Invalid customerID' });

    const [service] = await db.query('SELECT serviceID FROM Service WHERE serviceID = ?', [serviceID]);
    if (service.length === 0) return res.status(400).json({ message: 'Invalid serviceID' });

    const [result] = await db.query(
      'UPDATE Billing SET customerID = ?, serviceID = ?, invoiceDate = ?, totalAmount = ?, paymentStatus = ? WHERE invoiceID = ?',
      [customerID, serviceID, invoiceDate, totalAmount, paymentStatus, id]
    );

    if (result.affectedRows === 0) {
      return res.status(404).json({ message: 'Invoice not found' });
    }

    const [updatedInvoice] = await db.query('SELECT * FROM Billing WHERE invoiceID = ?', [id]);
    res.json({ message: 'Invoice updated successfully', invoice: updatedInvoice[0] });

  } catch (error) {
    console.error('Error updating invoice (admin):', error);
    res.status(500).json({ message: 'Error updating invoice' });
  }
});

// DELETE an invoice (admin only)
router.delete('/:id', adminMiddleware, async (req, res) => {
  try {
    const { id } = req.params;

    // Important: Check for associated payments before deleting an invoice
    const [payments] = await db.query('SELECT paymentID FROM Payment WHERE invoiceID = ?', [id]);
    if (payments.length > 0) {
      return res.status(400).json({ message: 'Cannot delete invoice with associated payments. Delete payments first.' });
    }

    const [result] = await db.query('DELETE FROM Billing WHERE invoiceID = ?', [id]);

    if (result.affectedRows === 0) {
      return res.status(404).json({ message: 'Invoice not found' });
    }

    res.json({ message: 'Invoice deleted successfully', invoiceID: id });

  } catch (error) {
    console.error('Error deleting invoice (admin):', error);
    // Handle potential foreign key issues if check above is insufficient
    if (error.code === 'ER_ROW_IS_REFERENCED_2') {
        return res.status(400).json({ message: 'Cannot delete invoice. It has associated records (payments, etc.).' });
    }
    res.status(500).json({ message: 'Error deleting invoice' });
  }
});

// PATCH Update invoice payment status (admin only)
router.patch('/:invoiceID/status', adminMiddleware, async (req, res) => {
  try {
    const { invoiceID } = req.params;
    const { paymentStatus } = req.body;

    // Validate payment status
    const validStatuses = ['pending', 'paid', 'cancelled'];
    if (!validStatuses.includes(paymentStatus)) {
      return res.status(400).json({ message: 'Invalid payment status' });
    }

    await db.query(
      'UPDATE Billing SET paymentStatus = ? WHERE invoiceID = ?',
      [paymentStatus, invoiceID]
    );

    await logAuditEvent({
      action: 'INVOICE_STATUS_UPDATED',
      actorId: req.user?.id || null,
      actorRole: req.user?.role || null,
      entityType: 'billing',
      entityId: Number(invoiceID),
      metadata: {
        paymentStatus,
      },
    });

    res.json({ message: 'Payment status updated successfully' });
  } catch (error) {
    console.error('Error updating payment status:', error);
    res.status(500).json({ message: 'Error updating payment status' });
  }
});

module.exports = router;