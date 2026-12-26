import pg from 'pg';
import { createApp } from './app.js';
import { loadConfig } from './config.js';

const config = loadConfig(process.env);

const pool = new pg.Pool({
  connectionString: config.databaseUrl,
  connectionTimeoutMillis: 5000,
});

// Without this handler, Node.js stops the backend when an idle connection
// breaks, for example when PostgreSQL restarts.
pool.on('error', (error) => {
  console.error('Lost an idle database connection:', error.message);
});

const server = createApp(pool).listen(config.port, (error) => {
  if (error) {
    throw error;
  }
  console.log(`Backend is running on port ${String(config.port)}`);
});

// Node.js is the main process in the container and ignores SIGTERM by default,
// so without this every stop would wait for the container's time limit.
process.on('SIGTERM', () => {
  server.close(() => {
    void pool.end();
  });
  server.closeIdleConnections();
});
