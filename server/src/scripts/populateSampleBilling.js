const db = require('../config/db');

async function populateSampleBilling() {
  try {
    console.log('Starting to populate sample billing data...');
    
    // Get existing customer
    const [customers] = await db.query('SELECT customerID FROM Customer LIMIT 1');
    
    if (customers.length === 0) {
      console.log('No customers found. Please create a customer account first.');
      return;
    }
    
    const customerId = customers[0].customerID;
    console.log(`Using customer with ID: ${customerId}`);
    
    // Get customer's vehicles
    const [vehicles] = await db.query('SELECT vehicleID FROM Vehicle WHERE customerID = ?', [customerId]);
    
    if (vehicles.length === 0) {
      console.log('No vehicles found for this customer. Please add a vehicle first.');
      return;
    }
    
    const vehicleId = vehicles[0].vehicleID;
    console.log(`Using vehicle with ID: ${vehicleId}`);
    
    // Create sample service
    const [serviceResult] = await db.query(
      'INSERT INTO Service (vehicleID, serviceType, serviceDate, description, serviceStatus) VALUES (?, ?, ?, ?, ?)',
      [vehicleId, 'Oil Change', new Date(), 'Regular maintenance - oil change', 'completed']
    );
    
    const serviceId = serviceResult.insertId;
    console.log(`Created service with ID: ${serviceId}`);
    
    // Create sample invoices with different statuses
    const invoices = [
      {
        customerID: customerId,
        serviceID: serviceId,
        invoiceDate: new Date(),
        totalAmount: 89.99,
        paymentStatus: 'paid'
      },
      {
        customerID: customerId,
        serviceID: serviceId,
        invoiceDate: new Date(Date.now() - 7 * 24 * 60 * 60 * 1000), // 1 week ago
        totalAmount: 149.99,
        paymentStatus: 'pending'
      },
      {
        customerID: customerId,
        serviceID: serviceId,
        invoiceDate: new Date(Date.now() - 30 * 24 * 60 * 60 * 1000), // 1 month ago
        totalAmount: 299.99,
        paymentStatus: 'paid'
      }
    ];
    
    for (const invoice of invoices) {
      const [result] = await db.query(
        'INSERT INTO Billing (customerID, serviceID, invoiceDate, totalAmount, paymentStatus) VALUES (?, ?, ?, ?, ?)',
        [invoice.customerID, invoice.serviceID, invoice.invoiceDate, invoice.totalAmount, invoice.paymentStatus]
      );
      
      console.log(`Created invoice with ID: ${result.insertId} and status: ${invoice.paymentStatus}`);
    }
    
    console.log('Sample billing data populated successfully!');
  } catch (error) {
    console.error('Error populating sample data:', error);
  } finally {
    db.end();
  }
}

populateSampleBilling();