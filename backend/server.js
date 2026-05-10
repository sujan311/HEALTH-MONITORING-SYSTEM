const express = require('express');
const mongoose = require('mongoose');
const cors = require('cors');
const path = require('path');

// --- 🚀 MANUAL ENV OVERRIDE (Fixes the "SID found: false" issue) ---
// Fill these in with your actual credentials from the Twilio Console
process.env.MONGO_URI = 'mongodb://localhost:27017/healthmonitor';
process.env.PORT = 5000;
process.env.JWT_SECRET = 'some_random_secret_here';
process.env.JWT_EXPIRE = '7d';
process.env.TWILIO_ACCOUNT_SID = 'AC106835694c1fbd74e15d043af1a77c01'; // Your SID
process.env.TWILIO_AUTH_TOKEN = '3119cbf6c8fd89c31f942a950bf2a804';         // Your Token
process.env.TWILIO_PHONE_NUMBER = '+12602613163';                     // Your Twilio Number

// --- 🕵️‍♂️ IMMEDIATE DEBUG CHECK ---
console.log("--- 🕵️‍♂️ ENV CHECK 🕵️‍♂️ ---");
console.log("SID found:", !!process.env.TWILIO_ACCOUNT_SID);
console.log("Phone found:", !!process.env.TWILIO_PHONE_NUMBER);
console.log("-----------------------");

const app = express();

// Middleware
app.use(cors({ origin: '*', credentials: true }));
app.use(express.json({ limit: '10mb' }));
app.use(express.urlencoded({ extended: true }));

// Serve static frontend files
app.use(express.static(path.join(__dirname, '../frontend')));

// Routes
const { router: authRouter } = require('./routes/auth');
const patientRouter = require('./routes/patient');
const doctorRouter = require('./routes/doctor');

app.use('/api/auth', authRouter);
app.use('/api/patient', patientRouter);
app.use('/api/doctor', doctorRouter);

// Health check
app.get('/api/health', (req, res) => {
  res.json({ success: true, message: 'Health Monitoring API running', timestamp: new Date() });
});

// Serve frontend pages
app.get('/', (req, res) => res.sendFile(path.join(__dirname, '../frontend/index.html')));
app.get('/login', (req, res) => res.sendFile(path.join(__dirname, '../frontend/login.html')));
app.get('/patient-dashboard', (req, res) => res.sendFile(path.join(__dirname, '../frontend/patient_dashboard.html')));
app.get('/add-health-data', (req, res) => res.sendFile(path.join(__dirname, '../frontend/add_health_data.html')));
app.get('/health-history', (req, res) => res.sendFile(path.join(__dirname, '../frontend/health_history.html')));
app.get('/doctor-dashboard', (req, res) => res.sendFile(path.join(__dirname, '../frontend/doctor_dashboard.html')));
app.get('/patient-report', (req, res) => res.sendFile(path.join(__dirname, '../frontend/patient_report.html')));
app.get('/admin', (req, res) => res.sendFile(path.join(__dirname, '../frontend/admin_panel.html')));

// Connect to MongoDB and start server
const PORT = process.env.PORT || 5000;
const mongoURI = process.env.MONGO_URI;

mongoose.connect(mongoURI)
  .then(() => {
    console.log('✅ MongoDB Connected');
    app.listen(PORT, () => {
      console.log(`🚀 Server running at http://localhost:${PORT}`);
      console.log(`📊 Health Monitoring System ready!`);
    });
  })
  .catch(err => {
    console.error('❌ MongoDB connection failed:', err.message);
    process.exit(1);
  });

module.exports = app;