const fs = require('fs');
const path = require('path');
const pool = require('../config/db');
const bcrypt = require('bcryptjs');

async function initializeDatabase() {
  try {
    // Read the schema file
    const schemaPath = path.join(__dirname, '../config/schema.sql');
    const schema = fs.readFileSync(schemaPath, 'utf8');

    // Split the schema into individual statements
    const statements = schema
      .split(';')
      .map(statement => statement.trim())
      .filter(statement => statement.length > 0);

    // Execute each statement separately
    for (const statement of statements) {
      try {
        await pool.query(statement);
        console.log('Executed:', statement.split('\n')[0]);
      } catch (error) {
        if (error.code === 'ER_DB_CREATE_EXISTS' || error.code === 'ER_TABLE_EXISTS_ERROR') {
          console.log('Database/Table already exists, continuing...');
        } else {
          console.error('Error executing statement:', statement.split('\n')[0]);
          console.error('Error:', error.message);
          throw error;
        }
      }
    }

    console.log('Database schema initialized successfully');

    // Create or update admin user with a hashed password
    const salt = await bcrypt.genSalt(10);
    const hashedPassword = await bcrypt.hash('admin123', salt);
    try {

      await pool.query(
        'INSERT INTO Admin (username, password, email) VALUES (?, ?, ?)',
        ['admin', hashedPassword, 'admin@garage.com']
      );
      console.log('Admin user created successfully');
    } catch (error) {
      if (error.code === 'ER_DUP_ENTRY') {
        // Update the admin password if the user already exists
        await pool.query(
          'UPDATE Admin SET password = ? WHERE username = ?',
          [hashedPassword, 'admin']
        );
        console.log('Admin password updated successfully');
      } else {
        throw error;
      }
    }

    process.exit(0);
  } catch (error) {
    console.error('Error initializing database:', error);
    process.exit(1);
  }
}

initializeDatabase(); 