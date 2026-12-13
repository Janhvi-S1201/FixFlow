// Test environment must be set before the app config is loaded.
process.env.NODE_ENV = 'test';
process.env.JWT_SECRET = 'test-only-secret-that-is-long-enough-123456';
process.env.CLIENT_ORIGINS = 'http://localhost:5173';
process.env.COOKIE_SAMESITE = 'lax';
process.env.TRUST_PROXY = '0';
process.env.MONGOMS_VERSION ||= '8.0.23';

const { MongoMemoryReplSet } = require('mongodb-memory-server-core');
const mongoose = require('mongoose');
const request = require('supertest');
const { connectDB, disconnectDB } = require('../config/db');
require('../models/User');
require('../models/Complaint');
require('../models/ActivityLog');
require('../models/Notification');

let mongo;

const useTestDatabase = () => {
  beforeAll(async () => {
    // Transactions need a replica set, which Atlas always provides.
    mongo = await MongoMemoryReplSet.create({ replSet: { count: 1 } });
    // Jest's sandbox cannot run the driver's dynamic import('os'), so supply the module.
    await connectDB(mongo.getUri('fixflow_test'), { runtimeAdapters: { os: require('os') } });
  }, 300000);

  afterEach(async () => {
    // Raw driver call: bypasses the append-only guard on activity logs.
    const collections = await mongoose.connection.db.collections();
    await Promise.all(collections.map((c) => c.deleteMany({})));
  });

  afterAll(async () => {
    await disconnectDB();
    await mongo?.stop();
  });
};

const post = (agent, url) => agent.post(url).set('X-Requested-With', 'FixFlow');

module.exports = { useTestDatabase, post, request };
