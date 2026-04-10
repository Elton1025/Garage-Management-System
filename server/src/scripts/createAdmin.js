const pool = require('../config/db');
const bcrypt = require('bcryptjs');

async function createAdminUser() {
  try {
    const plainPassword = 'admin123';
    
    // Hash the password before storing
    const salt = await bcrypt.genSalt(10);
    const hashedPassword = await bcrypt.hash(plainPassword, salt);
    
    // First, check if admin already exists
    const [existingAdmins] = await pool.query('SELECT * FROM Admin WHERE username = ?', ['admin']);
    
    if (existingAdmins.length > 0) {
      console.log('Admin user already exists, updating password...');
      // Update the existing admin's password
      await pool.query(
        'UPDATE Admin SET password = ? WHERE username = ?',
        [hashedPassword, 'admin']
      );
    } else {
      // Insert new admin user
      await pool.query(
        'INSERT INTO Admin (username, password, email) VALUES (?, ?, ?)',
        ['admin', hashedPassword, 'admin@garage.com']
      );
    }

    console.log('Admin user created/updated successfully with hashed password');
    console.log('Username: admin');
    console.log('Password: admin123 (stored as hashed in database)');
    process.exit(0);
  } catch (error) {
    console.error('Error creating admin user:', error);
    process.exit(1);
  }
}

createAdminUser();