const mongoose = require('mongoose');
const dns = require('node:dns');

dns.setServers([
  '1.1.1.1',
  '1.0.0.1',
  '8.8.8.8',
  '8.8.4.4'
]);

const MAX_RETRIES = 5;
const RETRY_BASE_DELAY_MS = 2000;
const RETRY_MAX_DELAY_MS = 15000;

const connectionOptions = {
  // Keep TLS enabled and certificate validation intact.
  tls: true,
  retryWrites: true,
  retryReads: true,
  maxPoolSize: 10,
  minPoolSize: 0,
  serverSelectionTimeoutMS: 45000,
  connectTimeoutMS: 30000,
  socketTimeoutMS: 60000,
  heartbeatFrequencyMS: 10000
};

mongoose.connection.on('disconnected', () => {
  console.warn('MongoDB disconnected. The driver will attempt to reconnect.');
});

mongoose.connection.on('reconnected', () => {
  console.log('MongoDB reconnected successfully.');
});

mongoose.connection.on('error', (error) => {
  console.error('MongoDB connection error:', error.message);
});

const delay = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

const connectDB = async () => {
  for (let attempt = 1; attempt <= MAX_RETRIES; attempt += 1) {
    try {
      await mongoose.connect(process.env.MONGO_URI, connectionOptions);
      console.log('MongoDB Connected Successfully');
      return;
    } catch (error) {
      console.error(
        `MongoDB connection attempt ${attempt}/${MAX_RETRIES} failed:`,
        error.message
      );

      if (error.message && error.message.includes('SSL alert number 80')) {
        console.error(
          'Atlas rejected the TLS handshake. Check Network Access (IP allowlist) and the cluster status in MongoDB Atlas.'
        );
      }

      if (attempt === MAX_RETRIES) {
        console.error('MongoDB Connection Failed after all retries.');
        process.exit(1);
      }

      const waitMs = Math.min(
        RETRY_BASE_DELAY_MS * 2 ** (attempt - 1),
        RETRY_MAX_DELAY_MS
      );

      console.log(`Retrying MongoDB connection in ${waitMs / 1000}s...`);
      await delay(waitMs);
    }
  }
};

module.exports = connectDB;
