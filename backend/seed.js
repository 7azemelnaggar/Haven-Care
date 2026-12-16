// Fills the database with the starter doctors and patient reviews from data.js.
// Run from the backend folder:  npm run seed
// Warning: this first deletes every doctor and review already in the database, then inserts the lists again.
// Appointments are left alone.
require('dotenv').config();

const mongoose = require('mongoose');
const Doctor = require('./models/Doctor');
const Review = require('./models/Review');
const { doctors, reviews } = require('./data');

const MONGODB_URI = process.env.MONGODB_URI || 'mongodb://127.0.0.1:27017/haven-care';

// "monthsAgo: 3" in data.js -> a date three months before today
const monthsBefore = (months) => {
  const date = new Date();
  date.setMonth(date.getMonth() - months);
  return date;
};

async function seed() {
  await mongoose.connect(MONGODB_URI);
  console.log(`Connected to MongoDB at ${MONGODB_URI}`);

  const removedDoctors = await Doctor.deleteMany({});
  console.log(`Removed ${removedDoctors.deletedCount} existing doctor(s)`);

  const insertedDoctors = await Doctor.insertMany(doctors); // runs the schema validators on every doctor
  console.log(`Inserted ${insertedDoctors.length} doctors:`);
  for (const doctor of insertedDoctors) {
    console.log(`  - ${doctor.name} (${doctor.specialty}, ${doctor.clinic})`);
  }

  const removedReviews = await Review.deleteMany({});
  console.log(`Removed ${removedReviews.deletedCount} existing review(s)`);

  const insertedReviews = await Review.insertMany(
    reviews.map(({ monthsAgo, ...review }, index) => ({ ...review, date: monthsBefore(monthsAgo), order: index }))
  );
  console.log(`Inserted ${insertedReviews.length} reviews`);
}

seed()
  .then(() => mongoose.disconnect())
  .catch(async (err) => {
    console.error('Seeding failed:', err.message);
    await mongoose.disconnect();
    process.exit(1);
  });
