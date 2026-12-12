const app = require('./app');
const env = require('./config/env');
const db = require('./config/db');

let server;

const startServer = async () => {
  try {
    const dbInfo = await db.testConnection();
    console.log(
      `[Database] Terhubung ke PostgreSQL '${dbInfo.db_name}' pada ${dbInfo.current_time}`
    );
  } catch (err) {
    const reason = err.message || err.code || 'Unknown error';
    console.warn(
      `[Database] Peringatan: Belum dapat terhubung ke PostgreSQL (${reason}). Pastikan service PostgreSQL aktif dan konfigurasi .env sudah sesuai.`
    );
  }

  server = app.listen(env.port, () => {
    console.log(
      `[Server] LMS Backend berjalan dalam mode '${env.nodeEnv}' di http://localhost:${env.port}`
    );
  });
};

const gracefulShutdown = async (signal) => {
  console.log(`\n[Server] Menerima sinyal ${signal}. Menutup server...`);
  if (server) {
    server.close(async () => {
      await db.pool.end();
      console.log('[Server] Koneksi server dan pool PostgreSQL berhasil ditutup.');
      process.exit(0);
    });
  } else {
    await db.pool.end();
    process.exit(0);
  }
};

process.on('SIGINT', () => gracefulShutdown('SIGINT'));
process.on('SIGTERM', () => gracefulShutdown('SIGTERM'));

process.on('unhandledRejection', (reason) => {
  console.error('[Unhandled Rejection]:', reason);
});

process.on('uncaughtException', (err) => {
  console.error('[Uncaught Exception]:', err);
  process.exit(1);
});

startServer();
