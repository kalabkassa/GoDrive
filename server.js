require('dotenv').config();
const express = require('express');
const nodemailer = require('nodemailer');
const cors = require('cors');
const path = require('path');

const app = express();
const publicDir = path.join(__dirname, 'public');

app.use(cors());
app.use(express.json());
app.use(express.static(publicDir));

// Shared Nodemailer transporter
const transporter = nodemailer.createTransport({
    host: process.env.SMTP_HOST,
    port: Number(process.env.SMTP_PORT) || 465,
    secure: Number(process.env.SMTP_PORT) === 465,
    auth: {
        user: process.env.SMTP_USER,
        pass: process.env.SMTP_PASS,
    },
});

// --- Page Routes ---

app.get('/', (req, res) => {
    res.sendFile(path.join(publicDir, 'index.html'));
});

app.get('/vehicles', (req, res) => {
    res.sendFile(path.join(publicDir, 'vehicles.html'));
});

// Single shared booking page (?vehicle=economy|suv|offroad|vans|luxury|ev)
app.get('/booking', (req, res) => {
    res.sendFile(path.join(publicDir, 'booking.html'));
});

// Redirect legacy per-car URLs into the single booking template
const legacyVehicleMap = {
    yaris: 'economy',
    dezire: 'economy',
    glory: 'ev',
    highroof: 'vans',
    toyota: 'suv',
};

app.get('/vehicles/:id', (req, res) => {
    const carId = req.params.id.toLowerCase();
    const mappedKey = legacyVehicleMap[carId];

    if (mappedKey) {
        return res.redirect(302, `/booking?vehicle=${encodeURIComponent(mappedKey)}`);
    }

    return res.status(404).send('Vehicle not found');
});

app.get('/thankyou', (req, res) => {
    res.sendFile(path.join(publicDir, 'thankyou.html'));
});

// --- API Routes ---

app.post('/send-email', async (req, res) => {
    const {
        name,
        email,
        phone,
        car,
        serviceType = 'Self-Driven Rental',
        pickupDate,
        pickupTime,
        returnDate,
        returnTime,
    } = req.body;

    if (!name || !email || !phone) {
        return res.status(400).json({ success: false, error: 'Name, email, and phone are required.' });
    }

    try {
        await transporter.sendMail({
            from: `"Go Drive Website" <${process.env.SMTP_USER}>`,
            to: process.env.RECEIVER_EMAIL,
            subject: `New Booking: ${name} | ${pickupDate} – ${returnDate}`,
            text:
                `New car booking received:\n\n` +
                `Name: ${name}\nEmail: ${email}\nPhone: ${phone}\n` +
                `Car: ${car}\nService: ${serviceType}\n` +
                `Pickup: ${pickupDate} at ${pickupTime}\nReturn: ${returnDate} at ${returnTime}`,
            html: `<h2>New Car Booking Received</h2>
                <p><b>Name:</b> ${name}</p>
                <p><b>Email:</b> <a href="mailto:${email}">${email}</a></p>
                <p><b>Phone:</b> ${phone}</p>
                <p><b>Car:</b> ${car}</p>
                <p><b>Service:</b> ${serviceType}</p>
                <p><b>Pickup:</b> ${pickupDate} at ${pickupTime}</p>
                <p><b>Return:</b> ${returnDate} at ${returnTime}</p>
                <hr />
                <p style="font-size: 0.9em; color: #888;">Automated notification from Go Drive Car Rent &amp; General Trade.</p>`,
        });

        await transporter.sendMail({
            from: `"Go Drive" <${process.env.SMTP_USER}>`,
            to: email,
            subject: `Booking Received – ${car} from ${pickupDate} | Go Drive`,
            text:
                `Hi ${name},\n\nThanks for booking with Go Drive!\n\n` +
                `Car: ${car}\nService: ${serviceType}\n` +
                `Pickup: ${pickupDate} at ${pickupTime}\nReturn: ${returnDate} at ${returnTime}\n` +
                `Phone: ${phone}\nEmail: ${email}\n\n` +
                `HQ: Hayahulet Wuhalimat, NB Building, 7th Floor, Addis Ababa (24/7 Dispatch: +251 911 130 416 / +251 713 440 416)\n` +
                `— The Go Drive Team`,
            html: `<p>Hi ${name},</p>
                <p>Thank you for choosing <strong>Go Drive Car Rent &amp; General Trade</strong>! Your booking request has been received:</p>
                <table cellpadding="8" cellspacing="0" style="border-collapse: collapse;">
                  <tr><td><strong>Car:</strong></td><td>${car}</td></tr>
                  <tr><td><strong>Service:</strong></td><td>${serviceType}</td></tr>
                  <tr><td><strong>Pickup:</strong></td><td>${pickupDate} at ${pickupTime}</td></tr>
                  <tr><td><strong>Return:</strong></td><td>${returnDate} at ${returnTime}</td></tr>
                  <tr><td><strong>Phone:</strong></td><td>${phone}</td></tr>
                  <tr><td><strong>Email:</strong></td><td>${email}</td></tr>
                </table>
                <p>24/7 Dispatch: +251 911 130 416 / +251 713 440 416 · Hayahulet Wuhalimat, NB Building, 7th Floor, Addis Ababa.</p>
                <p>Safe travels!<br />— The <strong>Go Drive</strong> Team</p>`,
        });

        const reference = `GD-${Date.now().toString().slice(-6)}`;
        await saveBookingRecord({
        reference,
        createdAt: new Date().toISOString(),
        name,
        email,
        phone,
        car,
        vehicleKey,
        serviceType,
        days,
        pickupDate,
        pickupTime,
        returnDate,
        returnTime,
        estimatedTotal,
        });
        return res.json({ success: true, reference });
    } catch (error) {
        console.error(error);
        return res.status(500).json({ success: false, error: error.message });
    }
});

app.post('/newsletter', async (req, res) => {
    const { email } = req.body;

    if (!email) {
        return res.status(400).json({ success: false, message: 'Email is required' });
    }

    try {
        await transporter.sendMail({
            from: `"Newsletter" <${process.env.SMTP_USER}>`,
            to: process.env.RECEIVER_EMAIL,
            subject: 'New Newsletter Subscription',
            html: `<p>New subscription from: <b>${email}</b></p>`,
        });

        return res.json({ success: true, message: 'Subscription email sent' });
    } catch (error) {
        console.error(error);
        return res.status(500).json({ success: false, message: 'Failed to send email' });
    }
});

const fs = require('fs/promises');
const bookingsFile = path.join(__dirname, 'data', 'bookings.json');

async function saveBookingRecord(record) {
  await fs.mkdir(path.dirname(bookingsFile), { recursive: true });
  let existing = [];
  try {
    existing = JSON.parse(await fs.readFile(bookingsFile, 'utf8'));
  } catch (_) {
    existing = [];
  }
  existing.push(record);
  await fs.writeFile(bookingsFile, JSON.stringify(existing, null, 2));
}

const PORT = process.env.PORT || 3000;
//app.listen(PORT, () => {
//    console.log(`✅ Server running at http://localhost:${PORT}`);
//});

module.exports = app;
