const mongoose = require('mongoose');

const HealthDataSchema = new mongoose.Schema({
  patient: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true
  },
  recordedBy: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User'
  },
  timestamp: {
    type: Date,
    default: Date.now
  },
  // Vitals
  heartRate: {
    value: Number, // bpm
    status: { type: String, enum: ['normal', 'low', 'high', 'critical'] }
  },
  bloodPressure: {
    systolic: Number,
    diastolic: Number,
    status: { type: String, enum: ['normal', 'elevated', 'high', 'critical'] }
  },
  bloodGlucose: {
    value: Number, // mg/dL
    measurementType: { type: String, enum: ['fasting', 'postprandial', 'random'] },
    status: { type: String, enum: ['normal', 'low', 'high', 'critical'] }
  },
  oxygenSaturation: {
    value: Number, // %
    status: { type: String, enum: ['normal', 'low', 'critical'] }
  },
  temperature: {
    value: Number, // Celsius
    status: { type: String, enum: ['normal', 'low', 'elevated', 'high'] }
  },
  respiratoryRate: {
    value: Number, // breaths/min
    status: { type: String, enum: ['normal', 'low', 'high'] }
  },
  weight: Number, // kg
  // Symptoms
  symptoms: [String],
  notes: String,
  // Alert flags
  hasAlert: {
    type: Boolean,
    default: false
  },
  alertsSent: {
    type: Boolean,
    default: false
  },
  alertDetails: [String]
});

// Auto-compute statuses before save
HealthDataSchema.pre('save', function (next) {
  const alerts = [];

  // Heart Rate
  if (this.heartRate && this.heartRate.value) {
    const hr = this.heartRate.value;
    if (hr > 120) { this.heartRate.status = 'critical'; alerts.push(`Critical heart rate: ${hr} bpm`); }
    else if (hr > 100) { this.heartRate.status = 'high'; alerts.push(`High heart rate: ${hr} bpm`); }
    else if (hr < 40) { this.heartRate.status = 'critical'; alerts.push(`Critical low heart rate: ${hr} bpm`); }
    else if (hr < 50) { this.heartRate.status = 'low'; alerts.push(`Low heart rate: ${hr} bpm`); }
    else this.heartRate.status = 'normal';
  }

  // Blood Pressure
  if (this.bloodPressure && this.bloodPressure.systolic) {
    const sys = this.bloodPressure.systolic;
    const dia = this.bloodPressure.diastolic;
    if (sys >= 180 || dia >= 120) { this.bloodPressure.status = 'critical'; alerts.push(`Critical BP: ${sys}/${dia} mmHg`); }
    else if (sys >= 140 || dia >= 90) { this.bloodPressure.status = 'high'; alerts.push(`High BP: ${sys}/${dia} mmHg`); }
    else if (sys >= 130 || dia >= 80) this.bloodPressure.status = 'elevated';
    else this.bloodPressure.status = 'normal';
  }

  // Blood Glucose
  if (this.bloodGlucose && this.bloodGlucose.value) {
    const bg = this.bloodGlucose.value;
    if (bg > 300) { this.bloodGlucose.status = 'critical'; alerts.push(`Critical glucose: ${bg} mg/dL`); }
    else if (bg > 180) { this.bloodGlucose.status = 'high'; alerts.push(`High glucose: ${bg} mg/dL`); }
    else if (bg < 54) { this.bloodGlucose.status = 'critical'; alerts.push(`Critical low glucose: ${bg} mg/dL`); }
    else if (bg < 70) { this.bloodGlucose.status = 'low'; alerts.push(`Low glucose: ${bg} mg/dL`); }
    else this.bloodGlucose.status = 'normal';
  }

  // Oxygen Saturation
  if (this.oxygenSaturation && this.oxygenSaturation.value) {
    const spo2 = this.oxygenSaturation.value;
    if (spo2 < 90) { this.oxygenSaturation.status = 'critical'; alerts.push(`Critical SpO2: ${spo2}%`); }
    else if (spo2 < 95) { this.oxygenSaturation.status = 'low'; alerts.push(`Low SpO2: ${spo2}%`); }
    else this.oxygenSaturation.status = 'normal';
  }

  // Temperature
  if (this.temperature && this.temperature.value) {
    const temp = this.temperature.value;
    if (temp > 40) { this.temperature.status = 'high'; alerts.push(`High fever: ${temp}°C`); }
    else if (temp > 38.5) this.temperature.status = 'elevated';
    else if (temp < 35) { this.temperature.status = 'low'; alerts.push(`Low temperature: ${temp}°C`); }
    else this.temperature.status = 'normal';
  }

  this.alertDetails = alerts;
  this.hasAlert = alerts.length > 0;
  next();
});

module.exports = mongoose.model('HealthData', HealthDataSchema);