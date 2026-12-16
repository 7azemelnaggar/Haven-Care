const { isValidObjectId } = require('mongoose')
const Appointment = require('../models/Appointment')
const Doctor = require('../models/Doctor')
const rules = require('../utils/rules')

const DOCTOR_FIELDS = 'name specialty photo clinic'
const TAKEN = 'That time has already been requested. Please choose another time or day.'
const fail = (res, status, message) => res.status(status).json({ success: false, message })

// GET /api/appointments?email=
exports.list = async (req, res) => {
  const filter = {}
  if (req.query.email !== undefined) {
    const email = typeof req.query.email === 'string' ? req.query.email.trim().toLowerCase() : ''
    if (!rules.isEmail(email)) return fail(res, 400, 'Please provide a valid email.')
    filter.userEmail = email
  }
  const data = await Appointment.find(filter).populate('doctor', DOCTOR_FIELDS).sort({ date: -1, createdAt: -1 })
  res.json({ success: true, count: data.length, data })
}

// POST /api/appointments
exports.create = async (req, res) => {
  const input = rules.clean(req.body)
  const problem = rules.inputError(input)
  if (problem) return fail(res, 400, problem)

  if (input.doctorId && !isValidObjectId(input.doctorId)) return fail(res, 400, 'Invalid doctor id.')
  const doctor = input.doctorId
    ? await Doctor.findById(input.doctorId)
    : await Doctor.findOne({ name: input.doctorName })
  if (!doctor) return fail(res, 404, 'Doctor not found.')

  if (input.specialty && input.specialty !== 'Not sure yet' && input.specialty !== doctor.specialty)
    return fail(res, 400, `${doctor.name} does not work in ${input.specialty}.`)
  // Doctors added without working days (e.g. from manage.html) accept any day, as on the booking form.
  if (doctor.days && !doctor.days.includes(rules.weekday(input.date)))
    return fail(res, 400, `${doctor.name} is available ${doctor.days}. Please choose one of those days.`)

  const slot = { doctor: doctor._id, date: input.date, time: input.time }
  if (await Appointment.exists({ ...slot, status: 'Pending' })) return fail(res, 409, TAKEN)

  try {
    const { name, phone, email, userEmail, note } = input
    const created = await Appointment.create({ ...slot, specialty: doctor.specialty, name, phone, email, userEmail, note })
    await created.populate('doctor', DOCTOR_FIELDS)
    res.status(201).json({ success: true, data: created })
  } catch (err) {
    if (err.code === 11000) return fail(res, 409, TAKEN) // two requests raced for the same slot
    throw err
  }
}

// PATCH /api/appointments/:id/cancel   body: { email }
exports.cancel = async (req, res) => {
  const { id } = req.params
  if (!isValidObjectId(id)) return fail(res, 400, 'Invalid appointment id.')
  const email = typeof req.body?.email === 'string' ? req.body.email.trim().toLowerCase() : ''
  if (!rules.isEmail(email)) return fail(res, 400, 'Your email is required to cancel.')

  const appointment = await Appointment.findOne({ _id: id, userEmail: email })
  if (!appointment) return fail(res, 404, 'Appointment not found.')
  if (appointment.status === 'Cancelled') return fail(res, 400, 'This appointment is already cancelled.')
  if (appointment.date < rules.toYMD(new Date())) return fail(res, 400, 'Past appointments cannot be cancelled.')

  appointment.status = 'Cancelled'
  appointment.cancelledAt = new Date()
  await appointment.save()
  await appointment.populate('doctor', DOCTOR_FIELDS)
  res.json({ success: true, data: appointment })
}
