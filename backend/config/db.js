const mongoose = require('mongoose');

const connectDB = async () => {
  try {
    const conn = await mongoose.connect(process.env.MONGO_URI, {
      serverSelectionTimeoutMS: 5000,
    });
    console.log(`✓ MongoDB connected`);
  } catch (err) {
    console.error(`✗ MongoDB connection failed: ${err.message}`);
    console.error('  Check MONGO_URI in your .env file');
    process.exit(1);
  }
};

module.exports = connectDB;
