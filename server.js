require('dotenv').config();
const express = require("express");
const mongoose = require('mongoose');
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');

const app = express();

// Models
const User = require('./models/User');
const Car = require('./models/Car');
const Booking = require('./models/Booking');
const authMiddleware = require('./middleware/auth');

// Middleware
app.use(express.json());
app.use(express.static("public"));

// MongoDB Connection with error handling
let dbConnected = false;
mongoose.connect(process.env.MONGODB_URI).then(() => {
  console.log('MongoDB connected');
  dbConnected = true;
}).catch(err => {
  console.log('MongoDB not available - running in memory mode');
  dbConnected = false;
});

// In-memory fallback storage
let memoryUsers = [];
let memoryCars = [
  { id: 1, model: "Swift", rent: 1000, type: "Sedan", image: "https://images.unsplash.com/photo-1549399735-cef2e2c3f638?w=300&h=200&fit=crop", availability: true },
  { id: 2, model: "Innova", rent: 2000, type: "SUV", image: "https://images.unsplash.com/photo-1558618666-fcd25c85cd64?w=300&h=200&fit=crop", availability: true },
  { id: 3, model: "BMW X5", rent: 5000, type: "Luxury SUV", image: "https://images.unsplash.com/photo-1555215695-3004980ad54e?w=300&h=200&fit=crop", availability: true },
  { id: 4, model: "Audi A4", rent: 4000, type: "Sedan", image: "https://images.unsplash.com/photo-1606664515524-ed2f786a0bd6?w=300&h=200&fit=crop", availability: true },
  { id: 5, model: "Honda City", rent: 1500, type: "Sedan", image: "https://images.unsplash.com/photo-1549399735-cef2e2c3f638?w=300&h=200&fit=crop", availability: true },
  { id: 6, model: "Toyota Fortuner", rent: 3000, type: "SUV", image: "https://images.unsplash.com/photo-1558618666-fcd25c85cd64?w=300&h=200&fit=crop", availability: true },
  { id: 7, model: "Mercedes GLC", rent: 6000, type: "Luxury SUV", image: "https://images.unsplash.com/photo-1555215695-3004980ad54e?w=300&h=200&fit=crop", availability: true },
  { id: 8, model: "Hyundai Verna", rent: 1200, type: "Sedan", image: "https://images.unsplash.com/photo-1606664515524-ed2f786a0bd6?w=300&h=200&fit=crop", availability: true }
];
let memoryBookings = [];

// REGISTER
app.post("/register", async (req, res) => {
  try {
    const { name, email, password, role } = req.body;

    if (dbConnected) {
      // Check if user exists
      const existingUser = await User.findOne({ email });
      if (existingUser) {
        return res.status(400).json({ message: "User already exists" });
      }

      // Hash password
      const hashedPassword = await bcrypt.hash(password, 10);

      // Create user
      const user = new User({
        name,
        email,
        password: hashedPassword,
        role: email === 'admin@carrentals.com' ? 'admin' : role
      });

      await user.save();
      res.json({ message: "User registered successfully" });
    } else {
      // In-memory fallback
      const existingUser = memoryUsers.find(u => u.email === email);
      if (existingUser) {
        return res.status(400).json({ message: "User already exists" });
      }

      const hashedPassword = await bcrypt.hash(password, 10);
      memoryUsers.push({ 
        id: Date.now(), 
        name, 
        email, 
        password: hashedPassword, 
        role: email === 'admin@carrentals.com' ? 'admin' : role,
        createdAt: new Date()
      });
      res.json({ message: "User registered successfully" });
    }
  } catch (error) {
    res.status(500).json({ message: "Registration failed", error: error.message });
  }
});

// LOGIN
app.post("/login", async (req, res) => {
  try {
    const { email, password } = req.body;

    let user = null;
    if (dbConnected) {
      user = await User.findOne({ email });
    } else {
      user = memoryUsers.find(u => u.email === email);
    }

    if (!user) {
      return res.status(401).json({ message: "Invalid credentials" });
    }

    // Compare password
    const isPasswordValid = await bcrypt.compare(password, user.password);
    if (!isPasswordValid) {
      return res.status(401).json({ message: "Invalid credentials" });
    }

    // Generate JWT token
    const token = jwt.sign(
      { id: user.id || user._id, email: user.email, name: user.name, role: user.role },
      process.env.JWT_SECRET,
      { expiresIn: "24h" }
    );

    res.json({
      message: "Login successful",
      token,
      user: { id: user.id || user._id, name: user.name, email: user.email, role: user.role }
    });
  } catch (error) {
    res.status(500).json({ message: "Login failed", error: error.message });
  }
});

// GET CARS
app.get("/cars", async (req, res) => {
  try {
    const { search, type, price, sort } = req.query;
    
    if (dbConnected) {
      let query = { availability: true };
      
      // Search filter
      if (search) {
        query.model = { $regex: search, $options: 'i' };
      }
      
      // Type filter
      if (type) {
        query.type = type;
      }
      
      // Price filter
      if (price) {
        if (price === '0-2000') {
          query.rent = { $lt: 2000 };
        } else if (price === '2000-4000') {
          query.rent = { $gte: 2000, $lte: 4000 };
        } else if (price === '4000+') {
          query.rent = { $gt: 4000 };
        }
      }
      
      let sortOption = {};
      if (sort === 'price-low') {
        sortOption = { rent: 1 };
      } else if (sort === 'price-high') {
        sortOption = { rent: -1 };
      } else {
        sortOption = { model: 1 }; // Default sort by name
      }
      
      const cars = await Car.find(query).sort(sortOption);
      res.json(cars);
    } else {
      // In-memory fallback with filtering
      let cars = [...memoryCars];
      
      // Search filter
      if (search) {
        cars = cars.filter(car => 
          car.model.toLowerCase().includes(search.toLowerCase())
        );
      }
      
      // Type filter
      if (type) {
        cars = cars.filter(car => car.type === type);
      }
      
      // Price filter
      if (price) {
        if (price === '0-2000') {
          cars = cars.filter(car => car.rent < 2000);
        } else if (price === '2000-4000') {
          cars = cars.filter(car => car.rent >= 2000 && car.rent <= 4000);
        } else if (price === '4000+') {
          cars = cars.filter(car => car.rent > 4000);
        }
      }
      
      // Sort
      if (sort === 'price-low') {
        cars.sort((a, b) => a.rent - b.rent);
      } else if (sort === 'price-high') {
        cars.sort((a, b) => b.rent - a.rent);
      } else {
        cars.sort((a, b) => a.model.localeCompare(b.model));
      }
      
      res.json(cars);
    }
  } catch (error) {
    res.status(500).json({ message: "Failed to fetch cars", error: error.message });
  }
});

// GET BOOKINGS
app.get("/bookings", authMiddleware, async (req, res) => {
  try {
    const userId = req.user.id;
    if (dbConnected) {
      const bookings = await Booking.find({ userId })
        .populate('carId')
        .populate('userId');
      res.json(bookings);
    } else {
      const userBookings = memoryBookings.filter(b => b.userId === userId);
      const bookingsWithCars = userBookings.map(b => ({
        ...b,
        carId: memoryCars.find(c => c.id === b.carId)
      }));
      res.json(bookingsWithCars);
    }
  } catch (error) {
    res.status(500).json({ message: "Failed to fetch bookings", error: error.message });
  }
});

// RENT
app.post("/rent", authMiddleware, async (req, res) => {
  try {
    const { carId, pickupDate, returnDate, totalDays, totalPrice } = req.body;
    const userId = req.user.id;

    if (dbConnected) {
      // Find car
      const car = await Car.findById(carId);
      if (!car || !car.availability) {
        return res.status(400).json({ message: "Car not available" });
      }

      // Create booking
      const booking = new Booking({
        userId,
        carId,
        userEmail: req.user.email,
        pickupDate: new Date(pickupDate),
        returnDate: new Date(returnDate),
        totalDays,
        totalPrice
      });

      await booking.save();
      res.json({ message: "Booked", booking });
    } else {
      // In-memory fallback
      const car = memoryCars.find(c => c.id === parseInt(carId) || c.id === carId);
      if (!car) {
        return res.status(400).json({ message: "Car not available" });
      }

      memoryBookings.push({
        id: Date.now(),
        userId,
        carId,
        userEmail: req.user.email,
        pickupDate,
        returnDate,
        totalDays,
        totalPrice,
        status: 'active'
      });
      res.json({ message: "Booked" });
    }
  } catch (error) {
    res.status(500).json({ message: "Booking failed", error: error.message });
  }
});

// CANCEL BOOKING
app.post("/cancel-booking/:id", authMiddleware, async (req, res) => {
  try {
    const bookingId = req.params.id;
    const booking = await Booking.findByIdAndUpdate(
      bookingId,
      { status: "cancelled" },
      { new: true }
    );

    if (!booking) {
      return res.status(404).json({ message: "Booking not found" });
    }

    res.json({ message: "Booking cancelled", booking });
  } catch (error) {
    res.status(500).json({ message: "Cancel failed", error: error.message });
  }
});

// ADMIN ENDPOINTS

// Admin Dashboard Stats
app.get("/admin/stats", authMiddleware, async (req, res) => {
  try {
    const user = await User.findById(req.user.id);
    if (!user || user.role !== 'admin') {
      return res.status(403).json({ message: "Admin access required" });
    }

    if (dbConnected) {
      const totalCars = await Car.countDocuments();
      const totalBookings = await Booking.countDocuments();
      const activeBookings = await Booking.countDocuments({ status: 'active' });
      const totalUsers = await User.countDocuments();

      res.json({ totalCars, totalBookings, activeBookings, totalUsers });
    } else {
      res.json({
        totalCars: memoryCars.length,
        totalBookings: memoryBookings.length,
        activeBookings: memoryBookings.filter(b => b.status === 'active').length,
        totalUsers: memoryUsers.length
      });
    }
  } catch (error) {
    res.status(500).json({ message: "Failed to fetch stats", error: error.message });
  }
});

// Get All Bookings
app.get("/admin/bookings", authMiddleware, async (req, res) => {
  try {
    const user = await User.findById(req.user.id);
    if (!user || user.role !== 'admin') {
      return res.status(403).json({ message: "Admin access required" });
    }

    if (dbConnected) {
      const bookings = await Booking.find().populate('carId').populate('userId');
      res.json(bookings);
    } else {
      const bookingsWithDetails = memoryBookings.map(b => ({
        ...b,
        carId: memoryCars.find(c => c.id === b.carId),
        userId: memoryUsers.find(u => u.id === b.userId)
      }));
      res.json(bookingsWithDetails);
    }
  } catch (error) {
    res.status(500).json({ message: "Failed to fetch bookings", error: error.message });
  }
});

// Get All Users
app.get("/admin/users", authMiddleware, async (req, res) => {
  try {
    const user = await User.findById(req.user.id);
    if (!user || user.role !== 'admin') {
      return res.status(403).json({ message: "Admin access required" });
    }

    if (dbConnected) {
      const users = await User.find().select('-password');
      res.json(users);
    } else {
      const users = memoryUsers.map(u => ({
        ...u,
        password: undefined
      }));
      res.json(users);
    }
  } catch (error) {
    res.status(500).json({ message: "Failed to fetch users", error: error.message });
  }
});

// Add Car
app.post("/admin/add-car", authMiddleware, async (req, res) => {
  try {
    const user = await User.findById(req.user.id);
    if (!user || user.role !== 'admin') {
      return res.status(403).json({ message: "Admin access required" });
    }

    const { model, rent, type, image } = req.body;

    if (dbConnected) {
      const car = new Car({ model, rent, type, image });
      await car.save();
      res.json({ message: "Car added successfully", car });
    } else {
      const newCar = {
        id: Math.max(...memoryCars.map(c => c.id), 0) + 1,
        model,
        rent,
        type,
        image: image || 'https://via.placeholder.com/300x200/4CAF50/white?text=Car+Image',
        availability: true
      };
      memoryCars.push(newCar);
      res.json({ message: "Car added successfully", car: newCar });
    }
  } catch (error) {
    res.status(500).json({ message: "Failed to add car", error: error.message });
  }
});

// Delete Car
app.delete("/admin/delete-car/:id", authMiddleware, async (req, res) => {
  try {
    const user = await User.findById(req.user.id);
    if (!user || user.role !== 'admin') {
      return res.status(403).json({ message: "Admin access required" });
    }

    const carId = req.params.id;

    if (dbConnected) {
      await Car.findByIdAndDelete(carId);
      res.json({ message: "Car deleted successfully" });
    } else {
      const index = memoryCars.findIndex(c => c.id === parseInt(carId) || c.id === carId);
      if (index !== -1) {
        memoryCars.splice(index, 1);
      }
      res.json({ message: "Car deleted successfully" });
    }
  } catch (error) {
    res.status(500).json({ message: "Failed to delete car", error: error.message });
  }
});

// Initialize database with sample cars
app.get("/init-cars", async (req, res) => {
  try {
    const existingCars = await Car.countDocuments();
    if (existingCars > 0) {
      return res.json({ message: "Cars already initialized" });
    }

    const sampleCars = [
      { model: "Swift", rent: 1000, type: "Sedan", availability: true },
      { model: "Innova", rent: 2000, type: "SUV", availability: true },
      { model: "BMW X5", rent: 5000, type: "Luxury SUV", availability: true },
      { model: "Audi A4", rent: 4000, type: "Sedan", availability: true },
      { model: "Honda City", rent: 1500, type: "Sedan", availability: true },
      { model: "Toyota Fortuner", rent: 3000, type: "SUV", availability: true },
      { model: "Mercedes GLC", rent: 6000, type: "Luxury SUV", availability: true },
      { model: "Hyundai Verna", rent: 1200, type: "Sedan", availability: true }
    ];

    await Car.insertMany(sampleCars);
    res.json({ message: "Cars initialized successfully" });
  } catch (error) {
    res.status(500).json({ message: "Initialization failed", error: error.message });
  }
});

app.listen(3000, () => {
  console.log("Server running on http://localhost:3000");
  console.log("To initialize sample cars, visit: http://localhost:3000/init-cars");
});