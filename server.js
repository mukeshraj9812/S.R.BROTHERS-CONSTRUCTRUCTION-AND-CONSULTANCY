require('dotenv').config();
const express = require('express');
const path = require('path');
const fs = require('fs');
const cors = require('cors');
const nodemailer = require('nodemailer');
const { company } = require('./config');

const app = express();
const PORT = process.env.PORT || 3000;
const CONTACTS_FILE = path.join(__dirname, 'data', 'contacts.json');

// Email transport using environment-based SMTP configuration
const emailTransport = nodemailer.createTransport({
  host: process.env.SMTP_HOST,
  port: Number(process.env.SMTP_PORT || 587),
  secure: process.env.SMTP_SECURE === 'true',
  auth: process.env.SMTP_USER
    ? {
        user: process.env.SMTP_USER,
        pass: process.env.SMTP_PASS,
      }
    : undefined,
});

// Ensure data directory and contacts file exist
fs.mkdirSync(path.join(__dirname, 'data'), { recursive: true });
if (!fs.existsSync(CONTACTS_FILE)) {
  fs.writeFileSync(CONTACTS_FILE, JSON.stringify([] , null, 2));
}

app.use(cors());
app.use(express.json());
app.use(express.urlencoded({ extended: true }));

// Serve static frontend
app.use(express.static(path.join(__dirname, 'public')));

// Health check
app.get('/api/health', (req, res) => {
  res.json({ status: 'ok', message: 'Construction & Consultancy site backend running' });
});

// Contact form submission
app.post('/api/contact', (req, res) => {
  const { name, email, phone, serviceType, message } = req.body;

  if (!name || !email || !message) {
    return res.status(400).json({ success: false, error: 'Name, email, and message are required.' });
  }

  const submission = {
    id: Date.now(),
    name,
    email,
    phone: phone || '',
    serviceType: serviceType || 'General Inquiry',
    message,
    createdAt: new Date().toISOString(),
  };

  try {
    const existingRaw = fs.readFileSync(CONTACTS_FILE, 'utf-8');
    const existing = existingRaw ? JSON.parse(existingRaw) : [];
    existing.push(submission);
    fs.writeFileSync(CONTACTS_FILE, JSON.stringify(existing, null, 2));

    // Attempt to send email notification if SMTP is configured
    if (process.env.SMTP_HOST && process.env.SMTP_USER) {
      const mailOptions = {
        from: `"${company.name}" <${company.email}>`,
        to: company.email,
        subject: `New enquiry from ${name} - ${submission.serviceType}`,
        text: `New enquiry for ${company.name}\n\nName: ${name}\nEmail: ${email}\nPhone: ${submission.phone}\nService Type: ${submission.serviceType}\n\nMessage:\n${message}\n\nSubmitted at: ${submission.createdAt}`,
      };

      emailTransport
        .sendMail(mailOptions)
        .then(() => {
          console.log('Contact enquiry email sent successfully');
        })
        .catch((mailErr) => {
          console.error('Failed to send enquiry email', mailErr);
        });
    }

    return res.json({ success: true, message: 'Thank you for reaching out. We will contact you soon.' });
  } catch (err) {
    console.error('Error saving contact submission', err);
    return res.status(500).json({ success: false, error: 'Failed to save your message. Please try again later.' });
  }
});

// Root route to serve main page
app.get('/', (req, res) => {
  res.sendFile(path.join(__dirname, 'public', 'index.html'));
});

app.listen(PORT, () => {
  console.log(`Construction & Consultancy website running on http://localhost:${PORT}`);
});
