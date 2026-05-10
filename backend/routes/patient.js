const express = require('express');
const router = express.Router();
const User = require('../models/User');
const HealthData = require('../models/HealthData');
const { protect, authorize } = require('./auth');
const { sendSMSAlert } = require('../utils/smsService');

// @route GET /api/patient/dashboard
router.get('/dashboard', protect, async (req, res) => {
  try {
    const latestData = await HealthData.findOne({ patient: req.user._id }).sort({ timestamp: -1 });
    const totalRecords = await HealthData.countDocuments({ patient: req.user._id });
    const alertCount = await HealthData.countDocuments({ patient: req.user._id, hasAlert: true });
    const last7Days = new Date(Date.now() - 7 * 24 * 60 * 60 * 1000);
    const weeklyData = await HealthData.find({
      patient: req.user._id,
      timestamp: { $gte: last7Days }
    }).sort({ timestamp: 1 });

    const user = await User.findById(req.user._id).populate('assignedDoctor', 'name email specialization phone');

    res.json({ success: true, data: { latestData, totalRecords, alertCount, weeklyData, user } });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
});

// @route POST /api/patient/health-data
router.post('/health-data', protect, async (req, res) => {
  try {
    const healthData = await HealthData.create({ ...req.body, patient: req.user._id, recordedBy: req.user._id });

    // Send SMS alert if critical
    if (healthData.hasAlert) {
      const user = await User.findById(req.user._id).populate('assignedDoctor', 'name phone');
      if (user.phone) {
        await sendSMSAlert(user.phone, user.name, healthData.alertDetails);
      }
      if (user.assignedDoctor && user.assignedDoctor.phone) {
        await sendSMSAlert(user.assignedDoctor.phone, user.name, healthData.alertDetails);
      }
      if (user.emergencyContact && user.emergencyContact.phone) {
        await sendSMSAlert(user.emergencyContact.phone, user.name, healthData.alertDetails);
      }
      healthData.alertsSent = true;
      await healthData.save();
    }

    res.status(201).json({ success: true, data: healthData });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
});

// @route GET /api/patient/health-history
router.get('/health-history', protect, async (req, res) => {
  try {
    const { page = 1, limit = 20, startDate, endDate } = req.query;
    const query = { patient: req.user._id };
    if (startDate || endDate) {
      query.timestamp = {};
      if (startDate) query.timestamp.$gte = new Date(startDate);
      if (endDate) query.timestamp.$lte = new Date(endDate);
    }
    const total = await HealthData.countDocuments(query);
    const data = await HealthData.find(query)
      .sort({ timestamp: -1 })
      .skip((page - 1) * limit)
      .limit(Number(limit));

    res.json({ success: true, data, total, pages: Math.ceil(total / limit), currentPage: Number(page) });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
});

// @route GET /api/patient/health-data/:id
router.get('/health-data/:id', protect, async (req, res) => {
  try {
    const data = await HealthData.findOne({ _id: req.params.id, patient: req.user._id });
    if (!data) return res.status(404).json({ success: false, message: 'Record not found' });
    res.json({ success: true, data });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
});

// @route GET /api/patient/stats
router.get('/stats', protect, async (req, res) => {
  try {
    const days = parseInt(req.query.days) || 30;
    const since = new Date(Date.now() - days * 24 * 60 * 60 * 1000);
    const records = await HealthData.find({ patient: req.user._id, timestamp: { $gte: since } }).sort({ timestamp: 1 });

    const stats = {
      heartRate: { values: [], avg: 0, min: 0, max: 0 },
      systolic: { values: [], avg: 0 },
      diastolic: { values: [], avg: 0 },
      glucose: { values: [], avg: 0 },
      oxygen: { values: [], avg: 0 },
      temperature: { values: [], avg: 0 },
      timestamps: []
    };

    records.forEach(r => {
      stats.timestamps.push(r.timestamp);
      if (r.heartRate?.value) stats.heartRate.values.push(r.heartRate.value);
      if (r.bloodPressure?.systolic) stats.systolic.values.push(r.bloodPressure.systolic);
      if (r.bloodPressure?.diastolic) stats.diastolic.values.push(r.bloodPressure.diastolic);
      if (r.bloodGlucose?.value) stats.glucose.values.push(r.bloodGlucose.value);
      if (r.oxygenSaturation?.value) stats.oxygen.values.push(r.oxygenSaturation.value);
      if (r.temperature?.value) stats.temperature.values.push(r.temperature.value);
    });

    const avg = arr => arr.length ? (arr.reduce((a, b) => a + b, 0) / arr.length).toFixed(1) : null;
    const min = arr => arr.length ? Math.min(...arr) : null;
    const max = arr => arr.length ? Math.max(...arr) : null;

    stats.heartRate.avg = avg(stats.heartRate.values);
    stats.heartRate.min = min(stats.heartRate.values);
    stats.heartRate.max = max(stats.heartRate.values);
    stats.systolic.avg = avg(stats.systolic.values);
    stats.diastolic.avg = avg(stats.diastolic.values);
    stats.glucose.avg = avg(stats.glucose.values);
    stats.oxygen.avg = avg(stats.oxygen.values);
    stats.temperature.avg = avg(stats.temperature.values);

    res.json({ success: true, stats, totalRecords: records.length });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
});

// @route GET /api/patient/report/:patientId - Doctor/Admin access
router.get('/report/:patientId', protect, async (req, res) => {
  try {
    const patientId = req.params.patientId === 'me' ? req.user._id : req.params.patientId;
    if (req.user.role === 'patient' && patientId.toString() !== req.user._id.toString()) {
      return res.status(403).json({ success: false, message: 'Access denied' });
    }

    const patient = await User.findById(patientId).populate('assignedDoctor', 'name specialization email');
    const allData = await HealthData.find({ patient: patientId }).sort({ timestamp: -1 });
    const alertData = allData.filter(d => d.hasAlert);
    const latestData = allData[0] || null;

    res.json({ success: true, patient, allData, alertData, latestData, totalRecords: allData.length });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
});

module.exports = router;