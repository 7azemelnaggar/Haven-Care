// Fills the database with the starter doctors from data.js.
// Run from the backend folder:  npm run seed
// Warning: this first deletes every doctor already in the collection, then inserts the list again.
require('dotenv').config();

const mongoose = require('mongoose');
const Doctor = require('./models/Doctor');
const doctors = require('./data');

const MONGODB_URI = process.env.MONGODB_URI || 'mongodb://127.0.0.1:27017/haven-care';

async function seed() {
  await mongoose.connect(MONGODB_URI);
  console.log(`Connected to MongoDB at ${MONGODB_URI}`);

  const { deletedCount } = await Doctor.deleteMany({});
  console.log(`Removed ${deletedCount} existing doctor(s)`);

  const inserted = await Doctor.insertMany(doctors); // runs the schema validators on every doctor
  console.log(`Inserted ${inserted.length} doctors:`);
  for (const doctor of inserted) {
    console.log(`  - ${doctor.name} (${doctor.specialty}, ${doctor.clinic})`);
  }
}

seed()
  .then(() => mongoose.disconnect())
  .catch(async (err) => {
    console.error('Seeding failed:', err.message);
    await mongoose.disconnect();
    process.exit(1);
  });
