# 🏥 Health Monitoring System

A full-stack healthcare management platform designed to help patients, doctors, and administrators manage health records, monitor patient data, and streamline healthcare communication.

Repository:
[HEALTH-MONITORING-SYSTEM GitHub Repository](https://github.com/sujan311/HEALTH-MONITORING-SYSTEM?utm_source=chatgpt.com)

---

# 📌 Features

## 👨‍⚕️ Doctor Module

* Doctor dashboard
* View patient records
* Access patient health history
* Monitor reports and vitals

## 🧑‍🤝‍🧑 Patient Module

* Secure login system
* Add health data
* View medical history
* Generate health reports

## 🛠️ Admin Module

* Manage doctors and patients
* System monitoring
* User authentication management

## 📱 Additional Features

* SMS notification integration using Twilio
* Responsive frontend UI
* Authentication & authorization
* MongoDB database integration

---

# 🏗️ Tech Stack

## Frontend

* HTML5
* CSS3
* JavaScript

## Backend

* Node.js
* Express.js

## Database

* MongoDB

## Other Tools

* Twilio API
* bcryptjs
* dotenv

---

# 📂 Project Structure

```bash
HEALTH-MONITORING-SYSTEM/
│
├── backend/
│   ├── routes/
│   ├── utils/
│   ├── server.js
│   ├── seed.js
│   └── package.json
│
├── frontend/
│   ├── css/
│   ├── js/
│   ├── index.html
│   ├── login.html
│   ├── admin_panel.html
│   ├── doctor_dashboard.html
│   └── patient_dashboard.html
│
├── .gitignore
├── package.json
└── README.md
```

---

# ⚙️ Installation & Setup

## 1️⃣ Clone the Repository

```bash
git clone https://github.com/sujan311/HEALTH-MONITORING-SYSTEM.git
cd HEALTH-MONITORING-SYSTEM
```

---

## 2️⃣ Install Dependencies

### Backend

```bash
cd backend
npm install
```

### Root Dependencies

```bash
cd ..
npm install
```

---

## 3️⃣ Configure Environment Variables

Create a `.env` file inside the `backend` folder:

```env
PORT=5000
MONGO_URI=your_mongodb_connection
TWILIO_ACCOUNT_SID=your_twilio_sid
TWILIO_AUTH_TOKEN=your_twilio_token
TWILIO_PHONE_NUMBER=your_twilio_number
JWT_SECRET=your_secret_key
```

---

# ▶️ Running the Project

## Start Backend Server

```bash
cd backend
node server.js
```

Server runs on:

```bash
http://localhost:5000
```

---

## Open Frontend

Open:

```bash
frontend/index.html
```

in your browser.

---

# 🔐 Security Best Practices

* Never upload `.env` files to GitHub
* Store secrets using environment variables
* Rotate exposed API keys immediately
* Use `.gitignore` properly

---

# 📸 Screenshots

Add screenshots here for:

* Login Page
* Doctor Dashboard
* Patient Dashboard
* Admin Panel

---

# 🚀 Future Enhancements

* AI-based health prediction
* Real-time monitoring dashboard
* Video consultation support
* Cloud deployment
* Role-based access control
* Medical report PDF generation

---

# 👨‍💻 Author

**Sai Sujan Sarvesh**

---

