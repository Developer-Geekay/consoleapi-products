const mongoose = require('mongoose');

const MONGODB_URI = process.env.MONGODB_URI || "mongodb://127.0.0.1:27017/consoleapi_products?directConnection=true&serverSelectionTimeoutMS=2000&appName=mongosh+2.9.2";

async function connectToDatabase() {
  if (mongoose.connection.readyState >= 1) {
    return mongoose.connection;
  }

  try {
    const conn = await mongoose.connect(MONGODB_URI, {
      serverSelectionTimeoutMS: 5000,
    });
    console.log("Connected to MongoDB successfully");
    return conn;
  } catch (err) {
    console.error("MongoDB Connection Error:", err);
    throw err;
  }
}

module.exports = { connectToDatabase };
