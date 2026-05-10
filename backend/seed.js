/**
 * Seed Script — Creates demo users and sample health data
 * Run: node seed.js
 */
require('dotenv').config();
const mongoose = require('mongoose');
const User = require('./models/User');
const HealthData = require('./models/HealthData');

const rand = (min, max, dec = 0) => {
  const v = Math.random() * (max - min) + min;
  return dec ? parseFloat(v.toFixed(dec)) : Math.round(v);
};

async function seed() {
  await mongoose.connect(process.env.MONGO_URI);
  console.log('✅ Connected to MongoDB');

  // Clear existing demo data
  await User.deleteMany({ email: { $in: ['patient@demo.com', 'doctor@demo.com', 'admin@demo.com'] } });

  // Create admin
  const admin = await User.create({
    name: 'System Admin',
    email: 'admin@demo.com',
    password: 'demo123',
    role: 'admin',
    phone: '+91 9000000001',
  });
  console.log('✅ Admin created: admin@demo.com / demo123');

  // Create doctor
  const doctor = await User.create({
    name: 'Priya Sharma',
    email: 'doctor@demo.com',
    password: 'demo123',
    role: 'doctor',
    phone: '+91 9000000002',
    specialization: 'Cardiologist',
    licenseNumber: 'MCI-DL-2019-1234',
    gender: 'female',
  });
  console.log('✅ Doctor created: doctor@demo.com / demo123');

  // Create patient
  const patient = await User.create({
    name: 'Arjun Mehta',
    email: 'patient@demo.com',
    password: 'demo123',
    role: 'patient',
    phone: '+91 9000000003',
    dateOfBirth: new Date('1990-05-15'),
    gender: 'male',
    bloodGroup: 'O+',
    height: 175,
    weight: 72,
    assignedDoctor: doctor._id,
    medicalHistory: ['Hypertension', 'Type 2 Diabetes'],
    allergies: ['Penicillin'],
    currentMedications: ['Metformin 500mg', 'Amlodipine 5mg'],
    emergencyContact: { name: 'Sunita Mehta', phone: '+91 9000000004', relation: 'Spouse' },
  });

  // Add patient to doctor's list
  await User.findByIdAndUpdate(doctor._id, { $push: { assignedPatients: patient._id } });
  console.log('✅ Patient created: patient@demo.com / demo123');

  // Generate 30 days of health data
  const now = Date.now();
  const healthRecords = [];

  for (let i = 29; i >= 0; i--) {
    const timestamp = new Date(now - i * 24 * 60 * 60 * 1000 + rand(0, 6) * 3600 * 1000);
    const isAlert = i % 7 === 0; // Alert every 7 days

    healthRecords.push({
      patient: patient._id,
      recordedBy: patient._id,
      timestamp,
      heartRate: { value: isAlert ? rand(105, 120) : rand(62, 92) },
      bloodPressure: { systolic: isAlert ? rand(145, 165) : rand(115, 135), diastolic: isAlert ? rand(92, 100) : rand(75, 88) },
      bloodGlucose: { value: isAlert ? rand(185, 220) : rand(90, 150), measurementType: 'fasting' },
      oxygenSaturation: { value: isAlert ? rand(91, 94) : rand(96, 99) },
      temperature: { value: isAlert ? rand(381, 395) / 10 : rand(365, 374) / 10 },
      respiratoryRate: { value: rand(14, 18) },
      weight: rand(71, 73, 1),
      symptoms: isAlert ? ['Headache', 'Dizziness'] : [],
      notes: isAlert ? 'Feeling unwell today' : 'Routine check',
    });
  }

  // Use insertMany for performance (bypasses pre-save hook, but let's use create for status computation)
  for (const record of healthRecords) {
    await HealthData.create(record);
  }
  console.log(`✅ ${healthRecords.length} health records created`);

  console.log('\n🎉 Seed complete! Login credentials:');
  console.log('   Patient : patient@demo.com / demo123');
  console.log('   Doctor  : doctor@demo.com  / demo123');
  console.log('   Admin   : admin@demo.com   / demo123');

  await mongoose.disconnect();
  process.exit(0);
}

seed().catch(err => {
  console.error('❌ Seed failed:', err);
  process.exit(1);
});