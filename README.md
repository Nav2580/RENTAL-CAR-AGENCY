# Car Rental Agency

A full-stack car rental management system built with Node.js, Express, MongoDB, and vanilla JavaScript.

## Features

### 🚗 **Customer Features**
- User Registration & Login (JWT Authentication)
- Browse available cars with images
- Search & filter cars by type and price
- Date-based booking system with automatic price calculation
- View booking history
- Cancel bookings
- User dashboard

### 👨‍💼 **Admin Features**
- Admin Dashboard with statistics
- Car inventory management (add/delete cars)
- View all bookings and users
- Manage rental business

### 🔐 **Security**
- Password hashing with bcryptjs
- JWT token-based authentication
- Role-based access control (Admin/Customer)
- Protected API endpoints

### 💾 **Database**
- MongoDB for data persistence
- Mongoose ODM for schema management
- In-memory fallback mode for development

## Tech Stack

- **Frontend**: HTML, CSS, Vanilla JavaScript
- **Backend**: Node.js, Express.js
- **Database**: MongoDB, Mongoose
- **Authentication**: JWT, bcryptjs
- **Version Control**: Git & GitHub

## Project Structure

```
CAR RENTAL AGENCY/
├── Public/
│   ├── index.html
│   ├── login.html
│   ├── register.html
│   ├── dashboard.html
│   ├── cars.html
│   ├── bookings.html
│   ├── admin.html
│   ├── Style.css
│   └── Script.js
├── models/
│   ├── User.js
│   ├── Car.js
│   └── Booking.js
├── middleware/
│   └── auth.js
├── server.js
├── .env
├── .gitignore
├── package.json
└── README.md
```

## Installation

1. Clone the repository:
```bash
git clone https://github.com/yourusername/car-rental-agency.git
cd car-rental-agency
```

2. Install dependencies:
```bash
npm install
```

3. Set up environment variables in `.env`:
```
MONGODB_URI=mongodb://localhost:27017/car-rental-agency
JWT_SECRET=your_secret_key_here
PORT=3000
```

4. Start MongoDB:
```bash
mongod --dbpath C:\data\db
```

5. Run the server:
```bash
npm start
```

6. Open in browser:
```
http://localhost:3000
```

## Usage

### For Customers
1. Register a new account
2. Login with credentials
3. Browse available cars
4. Select dates and calculate price
5. Book a car
6. View and manage bookings

### For Admins
1. Register with email: `admin@carrentals.com`
2. Login as admin
3. Click "Admin" link on home page
4. Access dashboard, manage cars, view bookings and users

## API Endpoints

### Authentication
- `POST /register` - Register new user
- `POST /login` - Login user

### Cars
- `GET /cars` - Get all cars (with search/filter)
- `GET /admin/add-car` - Add new car (admin)
- `DELETE /admin/delete-car/:id` - Delete car (admin)

### Bookings
- `POST /rent` - Create booking
- `GET /bookings` - Get user bookings
- `POST /cancel-booking/:id` - Cancel booking

### Admin
- `GET /admin/stats` - Dashboard stats
- `GET /admin/bookings` - All bookings
- `GET /admin/users` - All users

## Future Enhancements

- Payment integration (Stripe/PayPal)
- Email notifications
- User reviews and ratings
- Advanced reporting
- Multi-language support
- Mobile app

## License

MIT License

## Author

Created as an HTML CSS Assignment
