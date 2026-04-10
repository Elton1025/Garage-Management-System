-- Create the database (if it doesn't exist)
CREATE DATABASE IF NOT EXISTS `garage-db`;
USE `garage-db`;

-- Login Table
CREATE TABLE IF NOT EXISTS Login (
    email VARCHAR(255) PRIMARY KEY,
    password VARCHAR(255) NOT NULL
);

-- Admin Table
CREATE TABLE IF NOT EXISTS Admin (
    adminID INT AUTO_INCREMENT PRIMARY KEY,
    username VARCHAR(255) UNIQUE,
    password VARCHAR(255),
    email VARCHAR(255) UNIQUE
);

-- Customer Table
CREATE TABLE IF NOT EXISTS Customer (
    customerID INT AUTO_INCREMENT PRIMARY KEY,
    email VARCHAR(255) UNIQUE,
    firstName VARCHAR(255) NOT NULL,
    lastName VARCHAR(255),
    contactNumber VARCHAR(20),
    address VARCHAR(255),
    FOREIGN KEY (email) REFERENCES Login(email)
);

-- Employee Table
CREATE TABLE IF NOT EXISTS Employee (
    employeeID INT AUTO_INCREMENT PRIMARY KEY,
    firstName VARCHAR(255),
    lastName VARCHAR(255),
    contactNumber VARCHAR(20),
    role VARCHAR(255),
    salary DECIMAL(10, 2)
);

-- Supplier Table
CREATE TABLE IF NOT EXISTS Supplier (
    supplierID INT AUTO_INCREMENT PRIMARY KEY,
    supplierName VARCHAR(255),
    contactInformation VARCHAR(255),
    address VARCHAR(255)
);

-- Vehicle Table
CREATE TABLE IF NOT EXISTS Vehicle (
    vehicleID INT AUTO_INCREMENT PRIMARY KEY,
    customerID INT NOT NULL,
    make VARCHAR(255),
    model VARCHAR(255),
    year INT,
    VIN VARCHAR(255) UNIQUE,
    licensePlate VARCHAR(255) UNIQUE,
    FOREIGN KEY (customerID) REFERENCES Customer(customerID)
);

-- Service Table
CREATE TABLE IF NOT EXISTS Service (
    serviceID INT AUTO_INCREMENT PRIMARY KEY,
    vehicleID INT,
    serviceType VARCHAR(255),
    serviceDate DATE,
    description TEXT,
    employeeID INT,
    serviceStatus VARCHAR(50),
    FOREIGN KEY (vehicleID) REFERENCES Vehicle(vehicleID),
    FOREIGN KEY (employeeID) REFERENCES Employee(employeeID)
);

-- Inventory Table
CREATE TABLE IF NOT EXISTS Inventory (
    itemID INT AUTO_INCREMENT PRIMARY KEY,
    itemName VARCHAR(255),
    description TEXT,
    quantity INT,
    unitPrice DECIMAL(10, 2),
    supplierID INT,
    FOREIGN KEY (supplierID) REFERENCES Supplier(supplierID)
);

-- ServiceParts Table - Tracks parts used in a service
CREATE TABLE IF NOT EXISTS ServiceParts (
    servicePartID INT AUTO_INCREMENT PRIMARY KEY,
    serviceID INT NOT NULL,
    itemID INT NOT NULL,
    quantity INT NOT NULL,
    pricePerUnit DECIMAL(10, 2) NOT NULL,
    FOREIGN KEY (serviceID) REFERENCES Service(serviceID) ON DELETE CASCADE,
    FOREIGN KEY (itemID) REFERENCES Inventory(itemID) ON DELETE RESTRICT
);

-- Billing Table
CREATE TABLE IF NOT EXISTS Billing (
    invoiceID INT AUTO_INCREMENT PRIMARY KEY,
    customerID INT,
    serviceID INT,
    invoiceDate DATE,
    totalAmount DECIMAL(10, 2),
    paymentStatus VARCHAR(50) DEFAULT 'pending',
    FOREIGN KEY (customerID) REFERENCES Customer(customerID),
    FOREIGN KEY (serviceID) REFERENCES Service(serviceID)
);

-- Payment Table
CREATE TABLE IF NOT EXISTS Payment (
    paymentID INT AUTO_INCREMENT PRIMARY KEY,
    invoiceID INT,
    paymentDate DATE,
    paymentAmount DECIMAL(10, 2),
    paymentMethod VARCHAR(255),
    FOREIGN KEY (invoiceID) REFERENCES Billing(invoiceID)
);

-- Trigger to decrease Inventory quantity when a part is used in a Service
DROP TRIGGER IF EXISTS trg_decrease_inventory_quantity;
CREATE TRIGGER trg_decrease_inventory_quantity
AFTER INSERT ON ServiceParts
FOR EACH ROW
UPDATE Inventory
SET quantity = quantity - NEW.quantity
WHERE itemID = NEW.itemID;
