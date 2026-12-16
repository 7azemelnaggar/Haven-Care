// Booking rules copied from Phase 1 (validation.js, booking.js, appointment.html).
const TIMES = ['Morning (8am–12pm)', 'Afternoon (12pm–4pm)', 'Evening (4pm–7pm)']
const DAYS = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat']
const NAME = /^[\p{L}\p{M}]{2,}(?:[ '\-][\p{L}\p{M}]{2,})+$/u
const EMAIL = /^[^\s@]+@[^\s@]+\.[A-Za-z]{2,}$/
const PHONE = /^(?:\+20|0)1[0125]\d{8}$/

const isEmail = (v) => EMAIL.test(v) && !v.includes('..')
const toYMD = (d) =>
  `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`
// Rejects impossible dates such as 2027-02-30.
const isRealDate = (v) =>
  /^\d{4}-\d{2}-\d{2}$/.test(v) &&
  !Number.isNaN(Date.parse(v)) &&
  new Date(v).toISOString().slice(0, 10) === v
const weekday = (v) => DAYS[new Date(v).getUTCDay()]

function dateError(value, now = new Date()) {
  if (!isRealDate(value)) return 'Date must be a real date in YYYY-MM-DD format.'
  const max = new Date(now)
  max.setFullYear(max.getFullYear() + 1)
  if (value < toYMD(now)) return 'Please choose today or a future date.'
  if (value > toYMD(max)) return 'Appointments can only be booked up to one year ahead.'
  return ''
}

// Takes any request body and returns clean strings only (blocks objects such as {"$ne": null}).
function clean(body = {}) {
  const text = (v) => (typeof v === 'string' ? v.trim() : '')
  const email = text(body.email).toLowerCase()
  return {
    doctorId: text(body.doctorId),
    doctorName: text(body.doctorName),
    specialty: text(body.specialty),
    date: text(body.date),
    time: text(body.time),
    name: text(body.name).replace(/\s+/g, ' '),
    phone: text(body.phone).replace(/[\s\-()]/g, ''),
    email,
    userEmail: text(body.userEmail).toLowerCase() || email,
    note: text(body.note),
  }
}

function inputError(data) {
  const missing = ['date', 'time', 'name', 'phone', 'email'].filter((f) => !data[f])
  if (!data.doctorId && !data.doctorName) missing.unshift('doctorId or doctorName')
  if (missing.length) return `Missing required fields: ${missing.join(', ')}.`
  if (data.name.length > 60 || !NAME.test(data.name)) return 'Please enter your full name (first and last name, letters only).'
  if (!isEmail(data.email) || !isEmail(data.userEmail)) return 'Please enter a valid email address.'
  if (!PHONE.test(data.phone)) return 'Please enter a valid Egyptian mobile number.'
  if (!TIMES.includes(data.time)) return `Time must be one of: ${TIMES.join(', ')}.`
  if (data.note.length > 300) return 'Please keep your note under 300 characters.'
  return dateError(data.date)
}

module.exports = { TIMES, isEmail, toYMD, weekday, dateError, clean, inputError }
