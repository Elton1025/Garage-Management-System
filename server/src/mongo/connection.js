const mongoose = require('mongoose');

async function connectMongo() {
  const mongoUri = process.env.MONGO_URI;

  if (!mongoUri) {
    console.warn('MongoDB: MONGO_URI not set. Skipping Mongo connection.');
    return;
  }

  try {
    await mongoose.connect(mongoUri, {
      serverSelectionTimeoutMS: 5000,
    });
    console.log('MongoDB connected successfully');
  } catch (error) {
    // Keep MySQL API fully functional even if Mongo is unavailable.
    console.warn('MongoDB unavailable, continuing without Mongo features:', error.message);
  }
}

function isMongoReady() {
  return mongoose.connection.readyState === 1;
}

module.exports = { connectMongo, isMongoReady };
