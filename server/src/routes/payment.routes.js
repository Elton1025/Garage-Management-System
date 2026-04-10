const express = require('express');
const router = express.Router();
const pool = require('../config/db');
const { adminMiddleware } = require('../middleware/auth.middleware'); // Corrected import

// --- Admin Routes ---

// GET all payments (Admin only)
router.get('/', adminMiddleware, async (req, res) => {
  try {
    const [payments] = await pool.query(`
      SELECT 
        p.paymentID, 
        p.invoiceID, 
        p.paymentAmount, -- Changed from p.amount
        p.paymentDate, 
        p.paymentMethod,
        CONCAT(c.firstName, ' ', c.lastName) as customerName,
        b.totalAmount as invoiceTotal
      FROM Payment p
      JOIN Billing b ON p.invoiceID = b.invoiceID
      JOIN Customer c ON b.customerID = c.customerID
      ORDER BY p.paymentDate DESC
    `);
    res.json(payments);
  } catch (error) {
    console.error('Error fetching payments:', error);
    res.status(500).json({ message: 'Error fetching payments' });
  }
});

// GET payment by ID (Admin only)
router.get('/:id', adminMiddleware, async (req, res) => {
  try {
    const { id } = req.params;
    const [payment] = await pool.query(`
      SELECT 
        p.*, 
        b.totalAmount as invoiceTotal,
        CONCAT(c.firstName, ' ', c.lastName) as customerName
      FROM Payment p
      JOIN Billing b ON p.invoiceID = b.invoiceID
      JOIN Customer c ON b.customerID = c.customerID
      WHERE p.paymentID = ?
    `, [id]);

    if (payment.length === 0) {
      return res.status(404).json({ message: 'Payment not found' });
    }
    res.json(payment[0]);
  } catch (error) {
    console.error('Error fetching payment by ID (admin):', error);
    res.status(500).json({ message: 'Error fetching payment' });
  }
});

// POST Record a new payment (Admin only)
router.post('/', adminMiddleware, async (req, res) => { // Using adminMiddleware
  try {
    // Use paymentAmount from request body
    const { invoiceID, paymentAmount, paymentDate, paymentMethod } = req.body; 

    // Validate paymentAmount instead of amount
    if (!invoiceID || !paymentAmount || !paymentDate) { 
      return res.status(400).json({ message: 'Invoice ID, payment amount, and payment date are required' });
    }
    if (paymentAmount <= 0) {
        return res.status(400).json({ message: 'Payment amount must be positive' });
    }

    // Start transaction
    await pool.query('START TRANSACTION');

    try {
        // 1. Insert payment record using paymentAmount
        const [result] = await pool.query(
          'INSERT INTO Payment (invoiceID, paymentAmount, paymentDate, paymentMethod) VALUES (?, ?, ?, ?)',
          [invoiceID, paymentAmount, paymentDate, paymentMethod || 'Cash'] 
        );
        const paymentID = result.insertId;

        // 2. Get the total amount paid for the invoice so far using paymentAmount
        const [totalPaidResult] = await pool.query(
            'SELECT SUM(paymentAmount) as totalPaid FROM Payment WHERE invoiceID = ?',
            [invoiceID]
        );
        const totalPaid = totalPaidResult[0].totalPaid || 0;

        // 3. Get the invoice total amount
        const [invoiceResult] = await pool.query(
            'SELECT totalAmount FROM Billing WHERE invoiceID = ?',
            [invoiceID]
        );
        if (invoiceResult.length === 0) {
            await pool.query('ROLLBACK');
            return res.status(404).json({ message: 'Invoice not found' });
        }
        const invoiceTotal = invoiceResult[0].totalAmount;        // 4. Update the invoice status based on payment
        let newPaymentStatus;
        if (totalPaid >= invoiceTotal) {
            newPaymentStatus = 'paid';
        } else if (totalPaid > 0) {
            newPaymentStatus = 'partially_paid';
        } else {
            newPaymentStatus = 'pending';
        }

        await pool.query(
            'UPDATE Billing SET paymentStatus = ? WHERE invoiceID = ?',
            [newPaymentStatus, invoiceID]
        );

        // Commit transaction
        await pool.query('COMMIT');

        res.status(201).json({ paymentID, message: 'Payment recorded successfully', newPaymentStatus });

    } catch (transactionError) {
        await pool.query('ROLLBACK');
        console.error('Error during payment transaction:', transactionError);
        res.status(500).json({ message: 'Error processing payment' });
    }
  } catch (error) {
    console.error('Error recording payment:', error);
    res.status(500).json({ message: 'Error recording payment' });
  }
});

// PUT Update a payment (Admin only)
// Note: Updating payments can be complex due to its effect on invoice status. 
// Consider if this is truly needed or if deleting/re-creating is better.
router.put('/:id', adminMiddleware, async (req, res) => {
  try {
    const { id } = req.params;
    const { invoiceID, paymentAmount, paymentDate, paymentMethod } = req.body;

    // Validation
    if (!invoiceID || !paymentAmount || !paymentDate) {
      return res.status(400).json({ message: 'Invoice ID, payment amount, and payment date are required' });
    }
    if (paymentAmount <= 0) {
      return res.status(400).json({ message: 'Payment amount must be positive' });
    }

    // Check if invoice exists
    const [invoiceExists] = await pool.query('SELECT invoiceID FROM Billing WHERE invoiceID = ?', [invoiceID]);
    if (invoiceExists.length === 0) {
        return res.status(400).json({ message: 'Invalid invoiceID' });
    }

    // Start transaction
    await pool.query('START TRANSACTION');

    try {
      // 1. Get OLD payment details to potentially revert invoice status change
      const [oldPayment] = await pool.query('SELECT invoiceID, paymentAmount FROM Payment WHERE paymentID = ?', [id]);
      if (oldPayment.length === 0) {
          await pool.query('ROLLBACK');
          return res.status(404).json({ message: 'Payment not found' });
      }
      const oldInvoiceID = oldPayment[0].invoiceID;

      // 2. Update the payment record
      const [updateResult] = await pool.query(
        'UPDATE Payment SET invoiceID = ?, paymentAmount = ?, paymentDate = ?, paymentMethod = ? WHERE paymentID = ?',
        [invoiceID, paymentAmount, paymentDate, paymentMethod || 'Cash', id]
      );

      if (updateResult.affectedRows === 0) {
          // Should have been caught above, but double-check
          await pool.query('ROLLBACK');
          return res.status(404).json({ message: 'Payment not found during update' });
      }

      // 3. Recalculate and update status for the NEW invoiceID
      const [newTotalPaidResult] = await pool.query('SELECT SUM(paymentAmount) as totalPaid FROM Payment WHERE invoiceID = ?', [invoiceID]);
      const newTotalPaid = newTotalPaidResult[0].totalPaid || 0;
      const [newInvoiceResult] = await pool.query('SELECT totalAmount FROM Billing WHERE invoiceID = ?', [invoiceID]);
      const newInvoiceTotal = newInvoiceResult[0].totalAmount;
      let newPaymentStatus = (newTotalPaid >= newInvoiceTotal) ? 'paid' : 'pending';
      await pool.query('UPDATE Billing SET paymentStatus = ? WHERE invoiceID = ?', [newPaymentStatus, invoiceID]);

      // 4. If the invoiceID changed, recalculate and update status for the OLD invoiceID
      if (oldInvoiceID !== invoiceID) {
          const [oldTotalPaidResult] = await pool.query('SELECT SUM(paymentAmount) as totalPaid FROM Payment WHERE invoiceID = ?', [oldInvoiceID]);
          const oldTotalPaid = oldTotalPaidResult[0].totalPaid || 0;
          const [oldInvoiceResult] = await pool.query('SELECT totalAmount FROM Billing WHERE invoiceID = ?', [oldInvoiceID]);
          // Check if old invoice still exists
          if (oldInvoiceResult.length > 0) {
              const oldInvoiceTotal = oldInvoiceResult[0].totalAmount;
              let oldPaymentStatus = (oldTotalPaid >= oldInvoiceTotal) ? 'paid' : 'pending';
              await pool.query('UPDATE Billing SET paymentStatus = ? WHERE invoiceID = ?', [oldPaymentStatus, oldInvoiceID]);
          }
      }

      // Commit transaction
      await pool.query('COMMIT');

      const [updatedPayment] = await pool.query('SELECT * FROM Payment WHERE paymentID = ?', [id]);
      res.json({ message: 'Payment updated successfully', payment: updatedPayment[0], newInvoiceStatus: newPaymentStatus });

    } catch (transactionError) {
      await pool.query('ROLLBACK');
      console.error('Error during payment update transaction:', transactionError);
      res.status(500).json({ message: 'Error processing payment update' });
    }
  } catch (error) {
    console.error('Error updating payment (admin):', error);
    res.status(500).json({ message: 'Error updating payment' });
  }
});

// DELETE a payment (Admin only)
router.delete('/:id', adminMiddleware, async (req, res) => {
  try {
    const { id } = req.params;

    // Start transaction
    await pool.query('START TRANSACTION');

    try {
        // 1. Get payment details BEFORE deleting
        const [payment] = await pool.query('SELECT invoiceID, paymentAmount FROM Payment WHERE paymentID = ?', [id]);
        if (payment.length === 0) {
            await pool.query('ROLLBACK');
            return res.status(404).json({ message: 'Payment not found' });
        }
        const { invoiceID } = payment[0];

        // 2. Delete the payment
        const [deleteResult] = await pool.query('DELETE FROM Payment WHERE paymentID = ?', [id]);
        if (deleteResult.affectedRows === 0) {
            // Should have been caught above
            await pool.query('ROLLBACK');
            return res.status(404).json({ message: 'Payment not found during delete' });
        }

        // 3. Recalculate total paid for the associated invoice
        const [totalPaidResult] = await pool.query('SELECT SUM(paymentAmount) as totalPaid FROM Payment WHERE invoiceID = ?', [invoiceID]);
        const totalPaid = totalPaidResult[0].totalPaid || 0;

        // 4. Get the invoice total amount
        const [invoiceResult] = await pool.query('SELECT totalAmount FROM Billing WHERE invoiceID = ?', [invoiceID]);
        if (invoiceResult.length > 0) { // Check if invoice still exists
            const invoiceTotal = invoiceResult[0].totalAmount;

            // 5. Update the invoice status (likely back to 'pending' unless other payments cover it)
            let newPaymentStatus = (totalPaid >= invoiceTotal) ? 'paid' : 'pending';
            await pool.query('UPDATE Billing SET paymentStatus = ? WHERE invoiceID = ?', [newPaymentStatus, invoiceID]);
        }

        // Commit transaction
        await pool.query('COMMIT');

        res.json({ message: 'Payment deleted successfully', paymentID: id });

    } catch (transactionError) {
        await pool.query('ROLLBACK');
        console.error('Error during payment deletion transaction:', transactionError);
        res.status(500).json({ message: 'Error processing payment deletion' });
    }

  } catch (error) {
    console.error('Error deleting payment (admin):', error);
    res.status(500).json({ message: 'Error deleting payment' });
  }
});

module.exports = router;
