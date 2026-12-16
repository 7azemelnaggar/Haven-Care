const mongoose = require('mongoose');

// Patient testimonials shown in the landing page's "What Our Patients Say" slider.
const reviewSchema = new mongoose.Schema(
  {
    name: { type: String, required: [true, 'Name is required'], trim: true },
    role: { type: String, trim: true, default: 'Patient' },
    visits: { type: Number, required: [true, 'Number of visits is required'], min: [1, 'Visits must be at least 1'] },
    rating: {
      type: Number,
      required: [true, 'Rating is required'],
      min: [1, 'Rating must be between 1 and 5'],
      max: [5, 'Rating must be between 1 and 5'],
    },
    text: { type: String, required: [true, 'Review text is required'], trim: true, maxlength: 200 },
    avatar: { type: String, trim: true, default: '' }, // photo URL; empty shows the first letter
    date: { type: Date, required: [true, 'Date is required'] }, // when the review was written
    order: { type: Number, default: 0 }, // position in the slider
  },
  { timestamps: true }
);

module.exports = mongoose.model('Review', reviewSchema);
