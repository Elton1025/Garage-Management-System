-- Add the ServiceParts table to track parts used in services
CREATE TABLE IF NOT EXISTS ServiceParts (
    servicePartID INT AUTO_INCREMENT PRIMARY KEY,
    serviceID INT NOT NULL,
    itemID INT NOT NULL,
    quantity INT NOT NULL,
    pricePerUnit DECIMAL(10, 2) NOT NULL,
    FOREIGN KEY (serviceID) REFERENCES Service(serviceID) ON DELETE CASCADE,
    FOREIGN KEY (itemID) REFERENCES Inventory(itemID) ON DELETE RESTRICT
);

-- Use this to add the table to your existing database
-- Just run this SQL script separately after your main schema is already in place
