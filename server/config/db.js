const mongoose = require('mongoose');

// Never let a connection string with credentials reach the logs.
const redact = (text) => String(text).replace(/\/\/[^@/\s]+@/g, '//<credentials>@');

const connectDB = async (uri, options = {}) => {
  await mongoose.connect(uri, { serverSelectionTimeoutMS: 10000, ...options });
  // Build indexes before serving traffic, so the unique email index is in force.
  const models = Object.values(mongoose.models);
  await Promise.all(models.map((model) => model.init()));
  return mongoose.connection;
};

const disconnectDB = () => mongoose.disconnect();

module.exports = { connectDB, disconnectDB, redact };
