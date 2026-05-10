const mongoose = require('mongoose');
const bcrypt = require('bcryptjs');

const UserSchema = new mongoose.Schema({
  name: {
    type: String,
    required: [true, 'Name is required'],
    trim: true
  },
  email: {
    type: String,
    required: [true, 'Email is required'],
    unique: true,
    lowercase: true,
    trim: true
  },
  password: {
    type: String,
    required: [true, 'Password is required'],
    minlength: 6,
    select: false
  },
  role: {
    type: String,
    enum: ['patient', 'doctor', 'admin'],
    default: 'patient'
  },
  phone: {
    type: String,
    trim: true
  },
  dateOfBirth: Date,
  gender: {
    type: String,
    enum: ['male', 'female', 'other']
  },
  bloodGroup: {
    type: String,
    enum: ['A+', 'A-', 'B+', 'B-', 'AB+', 'AB-', 'O+', 'O-']
  },
  height: Number,
  weight: Number,
  address: String,
  emergencyContact: {
    name: String,
    phone: String,
    relation: String
  },
  specialization: String,
  licenseNumber: String,
  assignedPatients: [{ type: mongoose.Schema.Types.ObjectId, ref: 'User' }],
  assignedDoctor: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
  medicalHistory: [String],
  allergies: [String],
  currentMedications: [String],
  isActive: {
    type: Boolean,
    default: true
  },
  lastLogin: Date,
  createdAt: {
    type: Date,
    default: Date.now
  }
});

// Hash password before save
UserSchema.pre('save', async function () {
  if (!this.isModified('password')) return;
  const salt = await bcrypt.genSalt(10);
  this.password = await bcrypt.hash(this.password, salt);
});

// Compare password
UserSchema.methods.matchPassword = async function (enteredPassword) {
  return await bcrypt.compare(enteredPassword, this.password);
};

// Virtual: BMI
UserSchema.virtual('bmi').get(function () {
  if (this.height && this.weight) {
    const heightM = this.height / 100;
    return (this.weight / (heightM * heightM)).toFixed(1);
  }
  return null;
});
// Add this near the bottom of your User.js file, before module.exports
UserSchema.pre('save', function(next) {
    if (this.isModified('phone') && this.phone) {
        // 1. Remove all spaces, dashes, and special characters
        let cleaned = this.phone.toString().replace(/[\s\-\(\)]/g, '');
        
        // 2. If it's 10 digits, add +91
        if (cleaned.length === 10) {
            cleaned = `+91${cleaned}`;
        } 
        // 3. If it starts with 91 but no +, add +
        else if (cleaned.startsWith('91') && cleaned.length === 12) {
            cleaned = `+${cleaned}`;
        }
        
        this.phone = cleaned;
    }
    next();
});
module.exports = mongoose.model('User', UserSchema);