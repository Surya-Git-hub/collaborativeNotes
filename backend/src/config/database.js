// backend/src/config/database.js
const mongoose = require('mongoose');

const connectDB = async () => {
  try {
    const uri = `${process.env.MONGODB_URI}collaborative-notes?replicaSet=rs0`;
    console.log('Connecting to MongoDB...', uri);
   const conn = await mongoose.connect(uri, {
      useNewUrlParser: true,
      useUnifiedTopology: true
    });
    console.log('MongoDB connected successfully');
    return conn.connection.db;
  } catch (error) {
    console.error('MongoDB connection error:', error.message);
    process.exit(1);
  }
};

module.exports = connectDB;