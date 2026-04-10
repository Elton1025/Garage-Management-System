const express = require('express');
const router = express.Router();
const pool = require('../config/db');
const { adminMiddleware } = require('../middleware/auth.middleware');

// --- Employee Management Routes ---

// GET all employees
router.get('/', adminMiddleware, async (req, res) => {
  try {
    console.log('Fetching all employees...');
    const [employees] = await pool.query('SELECT * FROM Employee ORDER BY employeeID DESC');
    console.log(`Found ${employees.length} employees`);
    res.json(employees);
  } catch (error) {
    console.error('Error fetching employees:', error);
    res.status(500).json({ message: 'Error fetching employees', error: error.message });
  }
});

// POST create a new employee
router.post('/', adminMiddleware, async (req, res) => {
  try {
    const { firstName, lastName, contactNumber, role, salary } = req.body;
    console.log('Creating new employee:', req.body);

    if (!firstName || !role) {
      return res.status(400).json({ message: 'First name and role are required' });
    }

    const [result] = await pool.query(
      'INSERT INTO Employee (firstName, lastName, contactNumber, role, salary) VALUES (?, ?, ?, ?, ?)',
      [firstName, lastName, contactNumber, role, salary || null]
    );

    const newEmployeeId = result.insertId;
    console.log(`Employee created with ID: ${newEmployeeId}`);
    
    // Fetch the newly created employee to return it
    const [newEmployee] = await pool.query('SELECT * FROM Employee WHERE employeeID = ?', [newEmployeeId]);

    res.status(201).json(newEmployee[0]);
  } catch (error) {
    console.error('Error creating employee:', error);
    res.status(500).json({ message: 'Error creating employee', error: error.message });
  }
});

// PUT update an employee
router.put('/:id', adminMiddleware, async (req, res) => {
  try {
    const { id } = req.params;
    const { firstName, lastName, contactNumber, role, salary } = req.body;
    console.log(`Updating employee ID ${id} with data:`, req.body);

    if (!firstName || !role) {
      return res.status(400).json({ message: 'First name and role are required' });
    }

    const [result] = await pool.query(
      'UPDATE Employee SET firstName = ?, lastName = ?, contactNumber = ?, role = ?, salary = ? WHERE employeeID = ?',
      [firstName, lastName, contactNumber, role, salary || null, id]
    );

    if (result.affectedRows === 0) {
      console.log(`Employee with ID ${id} not found for update`);
      return res.status(404).json({ message: 'Employee not found' });
    }

    console.log(`Employee ID ${id} updated successfully`);
    
    // Fetch the updated employee to return it
    const [updatedEmployee] = await pool.query('SELECT * FROM Employee WHERE employeeID = ?', [id]);

    res.json(updatedEmployee[0]);
  } catch (error) {
    console.error(`Error updating employee ID ${req.params.id}:`, error);
    res.status(500).json({ message: 'Error updating employee', error: error.message });
  }
});

// DELETE an employee
router.delete('/:id', adminMiddleware, async (req, res) => {
  try {
    const { id } = req.params;
    console.log(`Attempting to delete employee ID ${id}`);

    const [result] = await pool.query('DELETE FROM Employee WHERE employeeID = ?', [id]);

    if (result.affectedRows === 0) {
      console.log(`Employee with ID ${id} not found for deletion`);
      return res.status(404).json({ message: 'Employee not found' });
    }

    console.log(`Employee ID ${id} deleted successfully`);
    res.status(200).json({ message: 'Employee deleted successfully', employeeID: id });
  } catch (error) {
    console.error(`Error deleting employee ID ${req.params.id}:`, error);
    // Handle potential foreign key constraint errors (e.g., employee assigned to services)
    if (error.code === 'ER_ROW_IS_REFERENCED_2') { // MySQL specific error code
        return res.status(400).json({ message: 'Cannot delete employee. They are assigned to one or more services. Please reassign services first.' });
    }
    res.status(500).json({ message: 'Error deleting employee', error: error.message });
  }
});

module.exports = router;
