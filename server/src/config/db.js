const mongoose = require('mongoose');

const connectDB = async () => {
  const configuredUri = process.env.MONGODB_URI;

  // Determine which URI to try first
  const useDefaultLocalhost =
    !configuredUri || configuredUri === 'mongodb://localhost:27017/hunar';

  const primaryUri = useDefaultLocalhost
    ? 'mongodb://localhost:27017/hunar'
    : configuredUri;

  try {
    const conn = await mongoose.connect(primaryUri, {
      // Fail fast on the localhost probe (so the in-memory fallback kicks in
      // quickly), but give real remote clusters room for TLS + cold starts.
      serverSelectionTimeoutMS: useDefaultLocalhost ? 3000 : 10000,
    });
    console.log(`MongoDB Connected: ${conn.connection.host}`);
    return conn;
  } catch (primaryError) {
    // If the primary connection failed and we were using localhost,
    // try the in-memory MongoDB server
    if (useDefaultLocalhost) {
      console.log(
        'Local MongoDB not available. Starting in-memory MongoDB...'
      );
      try {
        const { MongoMemoryServer } = require('mongodb-memory-server');
        const mongod = await MongoMemoryServer.create();
        const memoryUri = mongod.getUri();
        console.log(`In-memory MongoDB URI: ${memoryUri}`);

        const conn = await mongoose.connect(memoryUri);
        console.log(`MongoDB (in-memory) Connected: ${conn.connection.host}`);
        console.log(
          'NOTE: This is a temporary in-memory database. Data will be lost on restart.'
        );
        return conn;
      } catch (memoryError) {
        console.error('In-memory MongoDB also failed:', memoryError.message);
        throw new Error(
          'No MongoDB available. Please start MongoDB or configure MONGODB_URI.'
        );
      }
    }

    // Custom URI failed — rethrow
    console.error('MongoDB connection error:', primaryError.message);
    throw primaryError;
  }
};

// Shared, retrying connection for serverless (Vercel). Reuses an open or
// in-progress connection; after a failure, the next call tries again.
let pending = null;
const ensureConnection = () => {
  if (mongoose.connection.readyState === 1) return Promise.resolve();
  if (!pending) {
    pending = connectDB()
      .then(() => {
        pending = null;
      })
      .catch((err) => {
        pending = null;
        throw err;
      });
  }
  return pending;
};

module.exports = connectDB;
module.exports.ensureConnection = ensureConnection;
