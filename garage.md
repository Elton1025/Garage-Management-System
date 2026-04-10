# 🚗 Garage Management System

A full-stack Garage Management System built with **React.js** for the frontend, **Express.js** for the backend, and **MySQL** as the database. This system efficiently manages customer details, vehicles, services, billing, inventory, employees, and payments.

---

## 🔧 Technologies Used

- **Frontend**: React.js (Vite or CRA)
- **Backend**: Node.js + Express.js
- **Database**: MySQL (`garage-db` database)
- **ORM/Query Builder**: Optional (Knex.js / Sequelize)
- **Authentication**: JWT or Sessions (recommended)

---

## 📊 Database Schema

Database Name: **`garage-db`**

Here’s the SQL schema for the database:

```sql
-- Create the database (if it doesn't exist)
CREATE DATABASE IF NOT EXISTS `garage-db`;
USE `garage-db`;

-- Login Table
CREATE TABLE Login (
    email VARCHAR(255) PRIMARY KEY,
    password VARCHAR(255) NOT NULL
);

-- Customer Table
CREATE TABLE Customer (
    customerID INT AUTO_INCREMENT PRIMARY KEY,
    email VARCHAR(255) UNIQUE,
    firstName VARCHAR(255) NOT NULL,
    lastName VARCHAR(255),
    contactNumber VARCHAR(20),
    address VARCHAR(255),
    FOREIGN KEY (email) REFERENCES Login(email)
);

-- Vehicle Table
CREATE TABLE Vehicle (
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
CREATE TABLE Service (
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
CREATE TABLE Inventory (
    itemID INT AUTO_INCREMENT PRIMARY KEY,
    itemName VARCHAR(255),
    description TEXT,
    quantity INT,
    unitPrice DECIMAL(10, 2),
    supplierID INT,
    FOREIGN KEY (supplierID) REFERENCES Supplier(supplierID)
);

-- Billing Table
CREATE TABLE Billing (
    invoiceID INT AUTO_INCREMENT PRIMARY KEY,
    customerID INT,
    serviceID INT,
    invoiceDate DATE,
    totalAmount DECIMAL(10, 2),
    paymentStatus VARCHAR(50),
    FOREIGN KEY (customerID) REFERENCES Customer(customerID),
    FOREIGN KEY (serviceID) REFERENCES Service(serviceID)
);

-- Employee Table
CREATE TABLE Employee (
    employeeID INT AUTO_INCREMENT PRIMARY KEY,
    firstName VARCHAR(255),
    lastName VARCHAR(255),
    contactNumber VARCHAR(20),
    role VARCHAR(255),
    salary DECIMAL(10, 2)
);

-- Admin Table
CREATE TABLE Admin (
    adminID INT AUTO_INCREMENT PRIMARY KEY,
    username VARCHAR(255) UNIQUE,
    password VARCHAR(255),
    email VARCHAR(255) UNIQUE
);

-- Supplier Table
CREATE TABLE Supplier (
    supplierID INT AUTO_INCREMENT PRIMARY KEY,
    supplierName VARCHAR(255),
    contactInformation VARCHAR(255),
    address VARCHAR(255)
);

-- Payment Table
CREATE TABLE Payment (
    paymentID INT AUTO_INCREMENT PRIMARY KEY,
    invoiceID INT,
    paymentDate DATE,
    paymentAmount DECIMAL(10, 2),
    paymentMethod VARCHAR(255),
    FOREIGN KEY (invoiceID) REFERENCES Billing(invoiceID)
);
CREATE TABLE ServiceParts (
    servicePartID INT AUTO_INCREMENT PRIMARY KEY,
    serviceID INT NOT NULL,
    itemID INT NOT NULL,
    quantity INT NOT NULL,
    pricePerUnit DECIMAL(10, 2) NOT NULL,
    FOREIGN KEY (serviceID) REFERENCES Service(serviceID) ON DELETE CASCADE,
    FOREIGN KEY (itemID) REFERENCES Inventory(itemID) ON DELETE RESTRICT
);
```
