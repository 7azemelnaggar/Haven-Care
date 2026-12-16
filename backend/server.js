require('dotenv').config();

const path = require('path');
const express = require('express');
const mongoose = require('mongoose');
const cors = require('cors');

const Doctor = require('./models/Doctor');
const Appointment = require('./models/Appointment');
const Review = require('./models/Review');
const rules = require('./utils/rules'); // booking validation shared with the tests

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

// ----- appointments API (second collection: created by visitors on appointment.html) -----
// Appointment routes answer { success, data } or { success: false, message }.

const APPOINTMENT_DOCTOR_FIELDS = 'name specialty photo clinic';
const SLOT_TAKEN = 'That time has already been requested. Please choose another time or day.';
const fail = (res, status, message) => res.status(status).json({ success: false, message });

// GET /api/appointments — all appointments; ?email= returns only that patient's bookings
app.get('/api/appointments', async (req, res) => {
  const filter = {};
  if (req.query.email !== undefined) {
    const email = typeof req.query.email === 'string' ? req.query.email.trim().toLowerCase() : '';
    if (!rules.isEmail(email)) return fail(res, 400, 'Please provide a valid email.');
    filter.userEmail = email;
  }
  const data = await Appointment.find(filter)
    .populate('doctor', APPOINTMENT_DOCTOR_FIELDS)
    .sort({ date: -1, createdAt: -1 });
  res.json({ success: true, count: data.length, data });
});

// POST /api/appointments — request an appointment
app.post('/api/appointments', async (req, res) => {
  const input = rules.clean(req.body);
  const problem = rules.inputError(input);
  if (problem) return fail(res, 400, problem);

  if (input.doctorId && !isValidId(input.doctorId)) return fail(res, 400, 'Invalid doctor id.');
  const doctor = input.doctorId
    ? await Doctor.findById(input.doctorId)
    : await Doctor.findOne({ name: input.doctorName });
  if (!doctor) return fail(res, 404, 'Doctor not found.');

  if (input.specialty && input.specialty !== 'Not sure yet' && input.specialty !== doctor.specialty)
    return fail(res, 400, `${doctor.name} does not work in ${input.specialty}.`);
  // Doctors added without working days (e.g. from manage.html) accept any day, as on the booking form.
  if (doctor.days && !doctor.days.includes(rules.weekday(input.date)))
    return fail(res, 400, `${doctor.name} is available ${doctor.days}. Please choose one of those days.`);

  const slot = { doctor: doctor._id, date: input.date, time: input.time };
  if (await Appointment.exists({ ...slot, status: 'Pending' })) return fail(res, 409, SLOT_TAKEN);

  try {
    const { name, phone, email, userEmail, note } = input;
    const created = await Appointment.create({ ...slot, specialty: doctor.specialty, name, phone, email, userEmail, note });
    await created.populate('doctor', APPOINTMENT_DOCTOR_FIELDS);
    res.status(201).json({ success: true, data: created });
  } catch (err) {
    if (err.code === 11000) return fail(res, 409, SLOT_TAKEN); // two requests raced for the same slot
    throw err;
  }
});

// PATCH /api/appointments/:id/cancel — cancel a booking. Body: { email }
app.patch('/api/appointments/:id/cancel', async (req, res) => {
  const { id } = req.params;
  if (!isValidId(id)) return fail(res, 400, 'Invalid appointment id.');
  const email = typeof req.body?.email === 'string' ? req.body.email.trim().toLowerCase() : '';
  if (!rules.isEmail(email)) return fail(res, 400, 'Your email is required to cancel.');

  const appointment = await Appointment.findOne({ _id: id, userEmail: email });
  if (!appointment) return fail(res, 404, 'Appointment not found.');
  if (appointment.status === 'Cancelled') return fail(res, 400, 'This appointment is already cancelled.');
  if (appointment.date < rules.toYMD(new Date())) return fail(res, 400, 'Past appointments cannot be cancelled.');

  appointment.status = 'Cancelled';
  appointment.cancelledAt = new Date();
  await appointment.save();
  await appointment.populate('doctor', APPOINTMENT_DOCTOR_FIELDS);
  res.json({ success: true, data: appointment });
});

// ----- reviews API (patient testimonials shown on the landing page) -----

// GET /api/reviews — all reviews, in the order the landing page shows them
app.get('/api/reviews', async (req, res) => {
  const reviews = await Review.find().sort({ order: 1, createdAt: 1 });
  res.json(reviews);
});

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
