const env = require('../config/env');
const AppError = require('../utils/AppError');

const handlePostgresError = (err) => {
  switch (err.code) {
    case '23505': {
      // Unique constraint violation
      const match = err.detail && err.detail.match(/\(([^)]+)\)=\(([^)]+)\)/);
      const fieldInfo = match ? ` (${match[1]}: '${match[2]}')` : '';
      return new AppError(`Data sudah terdaftar${fieldInfo}. Gunakan nilai yang berbeda.`, 409);
    }
    case '23503':
      // Foreign key constraint violation
      return new AppError('Data referensi terkait tidak ditemukan di database.', 400);
    case '23502':
      // Not null violation
      return new AppError(`Kolom '${err.column || 'wajib'}' tidak boleh kosong.`, 400);
    case '22P02':
      // Invalid text representation (UUID / Enum)
      return new AppError('Format parameter ID (UUID) atau nilai tipe data (enum) tidak valid.', 400);
    case '22003':
      // Numeric value out of range
      return new AppError('Nilai angka berada di luar batas yang diizinkan.', 400);
    default:
      return null;
  }
};

// eslint-disable-next-line no-unused-vars
const errorHandler = (err, req, res, next) => {
  let error = err;

  // Handle malformed JSON payload from express.json()
  if (err instanceof SyntaxError && err.status === 400 && 'body' in err) {
    error = new AppError('Format JSON pada request body tidak valid.', 400);
  }

  // Handle JWT errors
  if (err.name === 'JsonWebTokenError') {
    error = new AppError('Token autentikasi tidak valid.', 401);
  } else if (err.name === 'TokenExpiredError') {
    error = new AppError('Sesi token autentikasi telah berakhir. Silakan login kembali.', 401);
  }

  // Handle PostgreSQL errors
  if (err.code && typeof err.code === 'string') {
    const pgError = handlePostgresError(err);
    if (pgError) {
      error = pgError;
    }
  }

  const statusCode = error.statusCode || 500;
  const status = error.status || (`${statusCode}`.startsWith('4') ? 'fail' : 'error');
  const message = error.isOperational
    ? error.message
    : env.nodeEnv === 'development'
      ? error.message || 'Terjadi kesalahan internal pada server.'
      : 'Terjadi kesalahan internal pada server.';

  if (statusCode >= 500) {
    console.error(`[ERROR] ${req.method} ${req.originalUrl} [${req.requestId || '-'}]:`, err);
  }

  const responsePayload = {
    success: false,
    status,
    message,
  };

  if (error.errors) {
    responsePayload.errors = error.errors;
  }

  if (req.requestId) {
    responsePayload.requestId = req.requestId;
  }

  if (env.nodeEnv === 'development' && err.stack) {
    responsePayload.stack = err.stack;
  }

  return res.status(statusCode).json(responsePayload);
};

module.exports = errorHandler;
