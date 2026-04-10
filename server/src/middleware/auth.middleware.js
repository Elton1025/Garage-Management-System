const jwt = require('jsonwebtoken');
const db = require('../config/db');

// Middleware to authenticate user JWT tokens
const authMiddleware = async (req, res, next) => {
  try {
    // Get token from header
    const token = req.header('Authorization')?.replace('Bearer ', '');
    
    if (!token) {
      return res.status(401).json({ message: 'No authentication token, access denied' });
    }

    // Verify token
    const decoded = jwt.verify(token, process.env.JWT_SECRET);
    
    // Set user data in request
    req.user = {
      id: decoded.id,
      email: decoded.email,
      role: decoded.role
    };
    
    next();
  } catch (error) {
    console.error('Auth middleware error:', error);
    res.status(401).json({ message: 'Token is not valid' });
  }
};

// Middleware to check if user is an admin
const adminMiddleware = async (req, res, next) => {
  try {
    // First run the auth middleware to verify the token
    authMiddleware(req, res, () => {
      // Check if user has admin role
      if (req.user && req.user.role === 'admin') {
        next();
      } else {
        return res.status(403).json({ message: 'Access denied. Admin privileges required.' });
      }
    });
  } catch (error) {
    console.error('Admin middleware error:', error);
    res.status(401).json({ message: 'Not authorized as admin' });
  }
};

module.exports = { authMiddleware, adminMiddleware };
