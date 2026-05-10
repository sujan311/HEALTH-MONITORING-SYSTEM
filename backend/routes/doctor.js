const express = require('express');
const router = express.Router();
const User = require('../models/User');
const HealthData = require('../models/HealthData');
const { protect, authorize } = require('./auth');

// @route GET /api/doctor/patients
router.get('/patients', protect, authorize('doctor', 'admin'), async (req, res) => {
  try {
    let patients;
    if (req.user.role === 'admin') {
      patients = await User.find({ role: 'patient' }).populate('assignedDoctor', 'name specialization');
    } else {
      patients = await User.find({ assignedDoctor: req.user._id, role: 'patient' });
    }

    // Get latest health data for each patient
    const patientsWithData = await Promise.all(patients.map(async (patient) => {
      const latest = await HealthData.findOne({ patient: patient._id }).sort({ timestamp: -1 });
      const alertCount = await HealthData.countDocuments({ patient: patient._id, hasAlert: true });
      return { ...patient.toObject(), latestData: latest, alertCount };
    }));

    res.json({ success: true, patients: patientsWithData });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
});

// @route GET /api/doctor/patient/:id
router.get('/patient/:id', protect, authorize('doctor', 'admin'), async (req, res) => {
  try {
    const patient = await User.findById(req.params.id).populate('assignedDoctor', 'name specialization');
    if (!patient) return res.status(404).json({ success: false, message: 'Patient not found' });

    const healthData = await HealthData.find({ patient: req.params.id }).sort({ timestamp: -1 }).limit(50);
    const alertData = healthData.filter(d => d.hasAlert);

    res.json({ success: true, patient, healthData, alertData });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
});

// @route POST /api/doctor/health-data/:patientId - Doctor adds data for patient
router.post('/health-data/:patientId', protect, authorize('doctor', 'admin'), async (req, res) => {
  try {
    const healthData = await HealthData.create({
      ...req.body,
      patient: req.params.patientId,
      recordedBy: req.user._id
    });
    res.status(201).json({ success: true, data: healthData });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
});

// @route PUT /api/doctor/assign/:patientId
router.put('/assign/:patientId', protect, authorize('doctor', 'admin'), async (req, res) => {
  try {
    const doctorId = req.body.doctorId || req.user._id;
    const patient = await User.findByIdAndUpdate(req.params.patientId, { assignedDoctor: doctorId }, { new: true });
    await User.findByIdAndUpdate(doctorId, { $addToSet: { assignedPatients: req.params.patientId } });
    res.json({ success: true, patient });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
});

// @route GET /api/doctor/alerts
router.get('/alerts', protect, authorize('doctor', 'admin'), async (req, res) => {
  try {
    let patientIds;
    if (req.user.role === 'admin') {
      const allPatients = await User.find({ role: 'patient' }, '_id');
      patientIds = allPatients.map(p => p._id);
    } else {
      const doctor = await User.findById(req.user._id);
      patientIds = doctor.assignedPatients;
    }

    const alerts = await HealthData.find({
      patient: { $in: patientIds },
      hasAlert: true
    })
      .populate('patient', 'name phone email')
      .sort({ timestamp: -1 })
      .limit(50);

    res.json({ success: true, alerts });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
});

// @route GET /api/doctor/dashboard
router.get('/dashboard', protect, authorize('doctor', 'admin'), async (req, res) => {
  try {
    let patientIds, totalPatients;
    if (req.user.role === 'admin') {
      const allPatients = await User.find({ role: 'patient' }, '_id');
      patientIds = allPatients.map(p => p._id);
      totalPatients = allPatients.length;
    } else {
      const doctor = await User.findById(req.user._id);
      patientIds = doctor.assignedPatients;
      totalPatients = patientIds.length;
    }

    const totalDoctors = req.user.role === 'admin' ? await User.countDocuments({ role: 'doctor' }) : null;
    const recentAlerts = await HealthData.find({
      patient: { $in: patientIds },
      hasAlert: true
    }).populate('patient', 'name').sort({ timestamp: -1 }).limit(10);

    const last24h = new Date(Date.now() - 24 * 60 * 60 * 1000);
    const recentRecords = await HealthData.countDocuments({
      patient: { $in: patientIds },
      timestamp: { $gte: last24h }
    });

    const criticalCount = recentAlerts.filter(a =>
      a.alertDetails.some(d => d.toLowerCase().includes('critical'))
    ).length;

    res.json({
      success: true,
      stats: { totalPatients, totalDoctors, recentAlerts, recentRecords, criticalCount }
    });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
});

// @route GET /api/doctor/list - for admin/patient assignment
router.get('/list', protect, async (req, res) => {
  try {
    const doctors = await User.find({ role: 'doctor', isActive: true }, 'name email specialization phone');
    res.json({ success: true, doctors });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
});

// Admin routes
// @route GET /api/doctor/admin/users
router.get('/admin/users', protect, authorize('admin'), async (req, res) => {
  try {
    const users = await User.find().populate('assignedDoctor', 'name').sort({ createdAt: -1 });
    res.json({ success: true, users });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
});

// @route PUT /api/doctor/admin/user/:id
router.put('/admin/user/:id', protect, authorize('admin'), async (req, res) => {
  try {
    const updates = { ...req.body };
    delete updates.password;

    // Remove empty fields
    Object.keys(updates).forEach(key => {
      if (updates[key] === '' || updates[key] === null || updates[key] === undefined) {
        delete updates[key];
      }
    });

    console.log('Updating user:', req.params.id, 'with:', updates);

    const user = await User.findByIdAndUpdate(
      req.params.id,
      { $set: updates },
      { new: true, runValidators: true }
    );

    if (!user) return res.status(404).json({ success: false, message: 'User not found' });

    console.log('User updated successfully:', user.name);
    res.json({ success: true, user });
  } catch (err) {
    console.error('Update error:', err.message);
    res.status(500).json({ success: false, message: err.message });
  }
});

// @route DELETE /api/doctor/admin/user/:id
router.delete('/admin/user/:id', protect, authorize('admin'), async (req, res) => {
  try {
    await User.findByIdAndDelete(req.params.id);
    await HealthData.deleteMany({ patient: req.params.id });
    res.json({ success: true, message: 'User deleted' });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
});

module.exports = router;