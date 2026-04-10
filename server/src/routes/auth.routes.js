const express = require('express');
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const { body, validationResult } = require('express-validator');
const pool = require('../config/db');
const { logAuditEvent } = require('../mongo/auditLogger');

const router = express.Router();

// Validation middleware
const loginValidation = [
  body('email').isEmail().withMessage('Please enter a valid email'),
  body('password').notEmpty().withMessage('Password is required'),
];

// Admin login validation - using username instead of email
const adminLoginValidation = [
  body('username').notEmpty().withMessage('Username is required'),
  body('password').notEmpty().withMessage('Password is required'),
];

const registerValidation = [
  body('email').isEmail().withMessage('Please enter a valid email'),
  body('password')
    .isLength({ min: 8 })
    .withMessage('Password must be at least 8 characters long')
    .matches(/^(?=.*[a-z])(?=.*[A-Z])(?=.*\d)/)
    .withMessage('Password must contain at least one uppercase letter, one lowercase letter, and one number'),
  body('firstName').notEmpty().withMessage('First name is required')
    .isLength({ min: 2 }).withMessage('First name should be at least 2 characters'),
  body('lastName').notEmpty().withMessage('Last name is required')
    .isLength({ min: 2 }).withMessage('Last name should be at least 2 characters'),
  body('phone').notEmpty().withMessage('Phone number is required')
    .matches(/^\+?[1-9]\d{1,14}$/).withMessage('Please enter a valid phone number'),
  body('address').notEmpty().withMessage('Address is required')
    .isLength({ min: 5 }).withMessage('Address should be at least 5 characters'),
];

// User Registration
router.post('/register', registerValidation, async (req, res) => {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({ message: errors.array()[0].msg });
    }

    const { email, password, firstName, lastName, phone, address } = req.body;

    // Check if user already exists
    const [existingUser] = await pool.query('SELECT email FROM Login WHERE email = ?', [email]);
    if (existingUser.length > 0) {
      return res.status(400).json({ message: 'User already exists' });
    }

    // Hash password
    const salt = await bcrypt.genSalt(10);
    const hashedPassword = await bcrypt.hash(password, salt);

    // Begin transaction
    const connection = await pool.getConnection();
    await connection.beginTransaction();

    try {
      // Insert into Login table
      await connection.query('INSERT INTO Login (email, password) VALUES (?, ?)', [
        email,
        hashedPassword,
      ]);

      // Insert into Customer table
      await connection.query(
        'INSERT INTO Customer (email, firstName, lastName, contactNumber, address) VALUES (?, ?, ?, ?, ?)',
        [email, firstName, lastName, phone, address]
      );

      await connection.commit();
      connection.release();

      res.status(201).json({ message: 'User registered successfully' });
    } catch (error) {
      await connection.rollback();
      connection.release();
      throw error;
    }
  } catch (error) {
    console.error('Registration error:', error);
    res.status(500).json({ message: 'Server error during registration. Please try again.' });
  }
});

// User Login
router.post('/login', loginValidation, async (req, res) => {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({ errors: errors.array() });
    }

    const { email, password } = req.body;

    // Get user from database
    const [users] = await pool.query('SELECT * FROM Login WHERE email = ?', [email]);
    if (users.length === 0) {
      return res.status(400).json({ message: 'Invalid credentials' });
    }

    const user = users[0];

    // Verify password
    const isMatch = await bcrypt.compare(password, user.password);
    if (!isMatch) {
      return res.status(400).json({ message: 'Invalid credentials' });
    }

    // Get customer details
    const [customers] = await pool.query('SELECT * FROM Customer WHERE email = ?', [email]);
    const customer = customers[0];

    // Create JWT token
    const token = jwt.sign(
      { 
        id: customer.customerID,
        email: customer.email,
        role: 'customer'
      },
      process.env.JWT_SECRET,
      { expiresIn: '1d' }
    );

    res.json({
      token,
      user: {
        id: customer.customerID,
        email: customer.email,
        firstName: customer.firstName,
        lastName: customer.lastName,
      },
    });
  } catch (error) {
    console.error('Login error:', error);
    res.status(500).json({ message: 'Server error' });
  }
});

// Admin Login
router.post('/admin/login', adminLoginValidation, async (req, res) => {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({ message: errors.array()[0].msg });
    }

    const { username, password } = req.body;

    console.log('Admin login attempt:', { username });

    // Get admin from database
    const [admins] = await pool.query('SELECT * FROM Admin WHERE username = ?', [username]);
    if (admins.length === 0) {
      console.log('Admin not found:', username);
      return res.status(400).json({ message: 'Invalid credentials' });
    }

    const admin = admins[0];

    // Verify password
    const isMatch = await bcrypt.compare(password, admin.password);
    if (!isMatch) {
      console.log('Invalid password for admin:', username);
      return res.status(400).json({ message: 'Invalid credentials' });
    }

    // Create JWT token
    const token = jwt.sign(
      { 
        id: admin.adminID,
        username: admin.username,
        role: 'admin'
      },
      process.env.JWT_SECRET,
      { expiresIn: '1d' }
    );

    console.log('Admin login successful:', username);

    await logAuditEvent({
      action: 'ADMIN_LOGIN_SUCCESS',
      actorId: admin.adminID,
      actorRole: 'admin',
      entityType: 'admin',
      entityId: admin.adminID,
      metadata: {
        username: admin.username,
        email: admin.email,
      },
    });

    res.json({
      token,
      user: {
        id: admin.adminID,
        username: admin.username,
        email: admin.email,
      },
    });
  } catch (error) {
    console.error('Admin login error:', error);
    res.status(500).json({ message: 'Server error during admin login' });
  }
});

module.exports = router;