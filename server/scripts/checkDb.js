// Confirms that MONGODB_URI connects and that this database user can read and write.
const mongoose = require('mongoose');
const env = require('../config/env');
const { redact } = require('../config/db');

(async () => {
  if (!env.mongoUri) throw new Error('MONGODB_URI is missing from .env');
  await mongoose.connect(env.mongoUri, { serverSelectionTimeoutMS: 10000 });
  const { db, host, name } = mongoose.connection;

  await db.admin().ping();
  const probe = db.collection('connection_probe');
  const { insertedId } = await probe.insertOne({ at: new Date() });
  await probe.deleteOne({ _id: insertedId });

  console.log(`OK: connected to ${host}, database "${name}", read/write works`);
})()
  .catch((error) => {
    console.error(`FAILED: ${redact(error.message)}`);
    process.exitCode = 1;
  })
  .finally(() => mongoose.disconnect());
