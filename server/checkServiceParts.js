// Test if ServiceParts table exists and is properly configured
const pool = require('./src/config/db');

async function checkServicePartsTable() {
  try {
    console.log('Checking ServiceParts table...');
    
    // Check if table exists
    const [tables] = await pool.query(`
      SELECT TABLE_NAME 
      FROM information_schema.TABLES 
      WHERE TABLE_SCHEMA = 'garage-db' 
      AND TABLE_NAME = 'ServiceParts'
    `);
    
    if (tables.length === 0) {
      console.log('ServiceParts table does not exist! You need to run the service_parts_schema.sql script.');
      console.log('Try running: mysql -u root -p garage-db < src/config/service_parts_schema.sql');
      return;
    }
    
    console.log('✅ ServiceParts table exists');
    
    // Check table structure
    const [columns] = await pool.query('DESCRIBE ServiceParts');
    console.log('Table structure:');
    columns.forEach(col => {
      console.log(`- ${col.Field}: ${col.Type} ${col.Null === 'NO' ? 'NOT NULL' : ''} ${col.Key === 'PRI' ? 'PRIMARY KEY' : ''}`);
    });
    
    // Test API endpoints
    console.log('\nTesting endpoints for service parts...');
    console.log('These endpoints should be available:');
    console.log('GET /api/admin/services/:id/parts');
    console.log('POST /api/admin/services/:id/parts');
    
    // Close connection
    await pool.end();
    console.log('\nIf the table exists but you still can\'t add parts, check the server logs for errors when you attempt to add a part.');
    
  } catch (error) {
    console.error('Error checking ServiceParts table:', error);
  }
}

checkServicePartsTable();
