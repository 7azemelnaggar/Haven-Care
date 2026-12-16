require('dotenv').config();

const path = require('path');
const express = require('express');
const mongoose = require('mongoose');
const cors = require('cors');

const Doctor = require('./models/Doctor');
const Appointment = require('./models/Appointment');

const PORT = process.env.PORT || 3000;
const MONGODB_URI = process.env.MONGODB_URI || 'mongodb://127.0.0.1:27017/haven-care';

const app = express();

// ----- middleware -----
app.use(cors()); // lets pages opened from another origin (e.g. Live Server) call the API
app.use(express.json());
app.use(express.static(path.join(__dirname, '..', 'frontend'))); // serves the Phase 1 pages

// ----- helpers -----
const isValidId = (id) => mongoose.Types.ObjectId.isValid(id) && String(new mongoose.Types.ObjectId(id)) === id;
const escapeRegex = (text) => text.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

// Fields a client may set. Anything else (like _id or timestamps) is ignored.
const DOCTOR_FIELDS = ['name', 'specialty', 'title', 'years', 'rating', 'reviews', 'clinic', 'days', 'languages', 'photo', 'bio', 'focus', 'education'];
const pickDoctorFields = (body) => {
  const data = {};
  for (const field of DOCTOR_FIELDS) {
    if (body && body[field] !== undefined) data[field] = body[field];
  }
  return data;
};

const badId = (res) => res.status(400).json({ error: 'Invalid doctor id' });
const notFound = (res) => res.status(404).json({ error: 'Doctor not found' });

// ----- doctors API -----

// GET /api/doctors — all doctors, with optional filters:
//   ?specialty=Cardiology   ?clinic=Park Slope   ?q=maya (name or specialty search)   ?minRating=4.5
app.get('/api/doctors', async (req, res) => {
  const { specialty, clinic, q, minRating } = req.query;
  const filter = {};

  if (specialty) filter.specialty = new RegExp(`^${escapeRegex(specialty)}$`, 'i');
  if (clinic) filter.clinic = new RegExp(`^${escapeRegex(clinic)}$`, 'i');
  if (q && q.trim()) {
    const pattern = new RegExp(escapeRegex(q.trim()), 'i');
    filter.$or = [{ name: pattern }, { specialty: pattern }];
  }
  if (minRating !== undefined) {
    const value = Number(minRating);
    if (Number.isNaN(value)) return res.status(400).json({ error: 'minRating must be a number' });
    filter.rating = { $gte: value };
  }

  const doctors = await Doctor.find(filter).sort({ name: 1 });
  res.json(doctors);
});

// GET /api/doctors/:id — one doctor
app.get('/api/doctors/:id', async (req, res) => {
  if (!isValidId(req.params.id)) return badId(res);
  const doctor = await Doctor.findById(req.params.id);
  if (!doctor) return notFound(res);
  res.json(doctor);
});

// POST /api/doctors — add a doctor
app.post('/api/doctors', async (req, res) => {
  const data = pickDoctorFields(req.body);
  if (Object.keys(data).length === 0) return res.status(400).json({ error: 'Doctor data is missing' });
  const doctor = await Doctor.create(data);
  res.status(201).json(doctor);
});

// PUT /api/doctors/:id — edit a doctor
app.put('/api/doctors/:id', async (req, res) => {
  if (!isValidId(req.params.id)) return badId(res);
  const data = pickDoctorFields(req.body);
  if (Object.keys(data).length === 0) return res.status(400).json({ error: 'No fields to update' });

  const doctor = await Doctor.findByIdAndUpdate(req.params.id, data, { new: true, runValidators: true });
  if (!doctor) return notFound(res);
  res.json(doctor);
});

// DELETE /api/doctors/:id — delete a doctor
app.delete('/api/doctors/:id', async (req, res) => {
  if (!isValidId(req.params.id)) return badId(res);
  const doctor = await Doctor.findByIdAndDelete(req.params.id);
  if (!doctor) return notFound(res);
  res.json({ message: 'Doctor deleted', doctor });
});

// ----- appointments API -----
// GET /api/appointments?email=   POST /api/appointments   PATCH /api/appointments/:id/cancel
app.use('/api/appointments', require('./routes/appointments'));

// ----- errors -----

// Unknown API route
app.use('/api', (req, res) => {
  res.status(404).json({ error: `Route not found: ${req.method} ${req.originalUrl}` });
});

// Errors thrown in the routes above (Express 5 passes async errors here automatically)
app.use((err, req, res, next) => {
  if (err.type === 'entity.parse.failed') {
    return res.status(400).json({ error: 'Request body is not valid JSON' });
  }
  if (err.name === 'ValidationError') {
    const details = Object.values(err.errors).map((e) => e.message);
    return res.status(400).json({ error: 'Invalid data', details });
  }
  if (err.name === 'CastError') {
    return res.status(400).json({ error: `Invalid value for ${err.path}` });
  }
  console.error(err);
  res.status(500).json({ error: 'Something went wrong on the server' });
});

// ----- start -----
mongoose
  .connect(MONGODB_URI)
  .then(async () => {
    console.log(`Connected to MongoDB at ${MONGODB_URI}`);
    await Appointment.init(); // builds the unique index that blocks double-booking a slot
    app.listen(PORT, () => console.log(`Haven Care running at http://localhost:${PORT}`));
  })
  .catch((err) => {
    console.error('Could not connect to MongoDB:', err.message);
    process.exit(1);
  });
