const { Schema, model, models } = require('mongoose')
const { TIMES } = require('../utils/rules')

const appointmentSchema = new Schema(
  {
    doctor: { type: Schema.Types.ObjectId, ref: 'Doctor', required: true },
    specialty: { type: String, required: true },
    date: { type: String, required: true, match: /^\d{4}-\d{2}-\d{2}$/ }, // string avoids time-zone shifts
    time: { type: String, required: true, enum: TIMES },
    name: { type: String, required: true, trim: true, maxlength: 60 },
    phone: { type: String, required: true },
    email: { type: String, required: true, lowercase: true, trim: true }, // contact email on the form
    userEmail: { type: String, required: true, lowercase: true, trim: true, index: true }, // owner of the booking
    note: { type: String, maxlength: 300, default: '' }, // optional
    status: { type: String, enum: ['Pending', 'Cancelled'], default: 'Pending' },
    cancelledAt: Date,
  },
  { timestamps: true },
)

// One Pending booking per doctor, day and time. MongoDB enforces this even for simultaneous requests.
appointmentSchema.index(
  { doctor: 1, date: 1, time: 1 },
  { unique: true, partialFilterExpression: { status: 'Pending' } },
)

module.exports = models.Appointment || model('Appointment', appointmentSchema)
