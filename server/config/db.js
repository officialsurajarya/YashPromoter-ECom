import mongoose from 'mongoose';

let cached = globalThis.__mongooseCache;
if (!cached) {
  cached = globalThis.__mongooseCache = { conn: null, promise: null };
}

const connectDB = async () => {
  if (cached.conn && mongoose.connection.readyState === 1) {
    return cached.conn;
  }

  const rawUri = process.env.MONGODB_URI;
  const uri = rawUri ? rawUri.trim().replace(/^["']|["']$/g, '') : '';
  if (!uri) {
    throw new Error('MONGODB_URI is not defined in environment variables.');
  }

  try {
    if (!cached.promise) {
      cached.promise = mongoose.connect(uri, {
        maxPoolSize: 10,
        serverSelectionTimeoutMS: 8000,
        socketTimeoutMS: 45000,
        family: 4,
      });
    }
    cached.conn = await cached.promise;
    console.log(`MongoDB connected: ${cached.conn.connection.host}/${cached.conn.connection.name}`);
    return cached.conn;
  } catch (error) {
    cached.promise = null;
    cached.conn = null;
    console.error('MongoDB connection error:', error.message);
    throw error;
  }
};

export default connectDB;
