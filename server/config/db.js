import mongoose from 'mongoose';

let cachedPromise = null;

const connectDB = async () => {
  if (mongoose.connection.readyState === 1) {
    return mongoose.connection;
  }

  const uri = process.env.MONGODB_URI;
  if (!uri) {
    throw new Error('MONGODB_URI is not defined in environment variables.');
  }

  try {
    if (!cachedPromise) {
      cachedPromise = mongoose.connect(uri, {
        maxPoolSize: 15,
        serverSelectionTimeoutMS: 8000,
        socketTimeoutMS: 45000,
      });
    }
    const conn = await cachedPromise;
    console.log(`MongoDB connected: ${conn.connection.host}/${conn.connection.name}`);
    return conn;
  } catch (error) {
    cachedPromise = null;
    console.error('MongoDB connection error:', error.message);
    throw error;
  }
};

export default connectDB;
