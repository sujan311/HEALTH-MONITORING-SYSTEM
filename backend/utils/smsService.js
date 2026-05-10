const twilio = require('twilio');

/**
 * Send SMS alert for critical health readings
 */
const sendSMSAlert = async (to, patientName, alerts) => {
  // 1. INITIALIZE: Check for credentials inside the function
  const accountSid = process.env.TWILIO_ACCOUNT_SID;
  const authToken = process.env.TWILIO_AUTH_TOKEN;
  const fromNumber = process.env.TWILIO_PHONE_NUMBER;

  if (!accountSid || !authToken || !fromNumber) {
    console.log('❌ [SMS Service] Twilio not configured. Check your server.js overrides.');
    return { success: false, reason: 'Twilio not configured' };
  }

  const client = twilio(accountSid, authToken);

  // 2. CLEAN THE NUMBER: 
  // Removes all spaces, dashes, and brackets. Fixes "+9 1 934..." to "+91934..."
  let cleanNumber = to.toString().replace(/[\s\-\(\)]/g, ''); 

  // 3. AUTO-FIX FORMATTING: Ensure it starts with the '+' and country code
  if (!cleanNumber.startsWith('+')) {
    if (cleanNumber.length === 10) {
      // If it's a 10-digit number, assume India (+91)
      cleanNumber = `+91${cleanNumber}`;
    } else if (cleanNumber.startsWith('91') && cleanNumber.length === 12) {
      // If it starts with 91 but no '+', add the '+'
      cleanNumber = `+${cleanNumber}`;
    }
  }

  const messageBody = `🚨 HEALTH ALERT for ${patientName}:\n${alerts.join('\n')}\nPlease check the Health Monitoring System immediately.`;

  try {
    const result = await client.messages.create({
      body: messageBody,
      from: fromNumber,
      to: cleanNumber
    });
    
    console.log(`✅ [SMS Service] Alert sent to ${cleanNumber}! SID: ${result.sid}`);
    return { success: true, sid: result.sid };
  } catch (err) {
    // This will catch the "Unverified Number" error if you haven't added it to Twilio Console
    console.error(`❌ [SMS Service] Error sending to ${cleanNumber}:`, err.message);
    return { success: false, reason: err.message };
  }
};

/**
 * Send appointment reminder SMS
 */
const sendAppointmentReminder = async (to, patientName, doctorName, dateTime) => {
  const accountSid = process.env.TWILIO_ACCOUNT_SID;
  const authToken = process.env.TWILIO_AUTH_TOKEN;
  
  if (!accountSid || !authToken) return { success: false };

  const client = twilio(accountSid, authToken);
  let cleanNumber = to.toString().replace(/[\s\-\(\)]/g, '');
  if (!cleanNumber.startsWith('+') && cleanNumber.length === 10) cleanNumber = `+91${cleanNumber}`;

  const message = `📅 Appointment Reminder: ${patientName}, you have an appointment with Dr. ${doctorName} on ${dateTime}.`;

  try {
    const result = await client.messages.create({
      body: message,
      from: process.env.TWILIO_PHONE_NUMBER,
      to: cleanNumber
    });
    return { success: true, sid: result.sid };
  } catch (err) {
    return { success: false, reason: err.message };
  }
};

module.exports = { sendSMSAlert, sendAppointmentReminder };