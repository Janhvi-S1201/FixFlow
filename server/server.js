const env = require('./config/env');
const { connectDB, disconnectDB, redact } = require('./config/db');
const createApp = require('./app');

const start = async () => {
  env.assertValid();

  const connection = await connectDB(env.mongoUri);
  console.log(`MongoDB connected (database: ${connection.name})`);

  const server = createApp().listen(env.port, (error) => {
    if (error) {
      console.error(`Could not listen on port ${env.port}: ${error.message}`);
      process.exit(1);
    }
    console.log(`FixFlow API listening on http://localhost:${env.port}`);
  });

  const shutdown = () => {
    server.close(async () => {
      await disconnectDB();
      process.exit(0);
    });
  };
  process.on('SIGINT', shutdown);
  process.on('SIGTERM', shutdown);
};

start().catch((error) => {
  console.error(`Startup failed: ${redact(error.message)}`);
  process.exit(1);
});
