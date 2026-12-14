const mongoose = require('mongoose');

// Main collection: the doctors the site lists, filters and shows on their own profile page.
const doctorSchema = new mongoose.Schema(
  {
    name: { type: String, required: [true, 'Name is required'], trim: true },
    specialty: { type: String, required: [true, 'Specialty is required'], trim: true },
    title: { type: String, trim: true, default: '' },
    years: {
      type: Number,
      required: [true, 'Years of experience is required'],
      min: [0, 'Years of experience cannot be negative'],
    },
    rating: {
      type: Number,
      min: [0, 'Rating must be between 0 and 5'],
      max: [5, 'Rating must be between 0 and 5'],
      default: 0,
    },
    reviews: { type: Number, min: [0, 'Reviews cannot be negative'], default: 0 },
    clinic: { type: String, required: [true, 'Clinic is required'], trim: true },
    days: { type: String, trim: true, default: '' },
    languages: { type: String, trim: true, default: '' },
    photo: { type: String, trim: true, default: '' },
    bio: { type: String, trim: true, default: '' },
    focus: { type: [String], default: [] },
    education: { type: String, trim: true, default: '' },
  },
  { timestamps: true }
);

module.exports = mongoose.model('Doctor', doctorSchema);
