# 🚗 Garage Management System

A full-stack Garage Management System built with React.js, Express.js, and MySQL.

## Features

- User Authentication (Customer & Admin)
- Vehicle Management
- Service Booking & Tracking
- Inventory Management
- Billing & Payments
- Admin Dashboard
- Customer Dashboard

## Prerequisites

- Node.js (v14 or higher)
- MySQL (v8 or higher)
- npm or yarn

## Installation

1. Clone the repository:

```bash
git clone <repository-url>
cd garage-db
```

2. Set up the database:

- Create a MySQL database named `garage-db`
- Run `npm run init-db` inside the `server` folder to initialize tables and seed admin data

3. Install server dependencies:

```bash
cd server
npm install
```

4. Configure environment variables:

- Copy `server/.env.example` to `server/.env`
- Update the database credentials and JWT secret

5. Configure client environment variables:

- Copy `client/.env.example` to `client/.env`

6. Install client dependencies:

```bash
cd ../client
npm install
```

## Running the Application

1. Start the server:

```bash
cd server
npm run dev
```

2. Start the client:

```bash
cd client
npm run dev
```

The application will be available at:

- Frontend: http://localhost:5173
- Backend: http://localhost:5000

## API Documentation

### Authentication Endpoints

- POST `/api/auth/register` - Register a new customer
- POST `/api/auth/login` - Customer login
- POST `/api/auth/admin/login` - Admin login

### Customer Endpoints

- GET `/api/vehicles` - Get customer's vehicles
- POST `/api/vehicles` - Add a new vehicle
- GET `/api/services` - Get customer's services
- POST `/api/services` - Book a new service

### Admin Endpoints

- GET `/api/admin/customers` - Get all customers
- GET `/api/admin/services` - Get all services
- GET `/api/admin/inventory` - Get inventory items
- POST `/api/admin/inventory` - Add inventory item

## Tech Stack

- **Frontend**: React.js, Material-UI, React Router, Formik
- **Backend**: Node.js, Express.js
- **Database**: MySQL
- **Authentication**: JWT
- **Form Validation**: Yup
- **API Testing**: Postman

## Contributing

1. Fork the repository
2. Create your feature branch (`git checkout -b feature/AmazingFeature`)
3. Commit your changes (`git commit -m 'Add some AmazingFeature'`)
4. Push to the branch (`git push origin feature/AmazingFeature`)
5. Open a Pull Request

## License

This project is licensed under the MIT License.
