const jwt = require('jsonwebtoken');
const db = require('../config/db');
const env = require('../config/env');
const AppError = require('../utils/AppError');
const asyncHandler = require('../utils/asyncHandler');

const extractBearerToken = (req) => {
  const authHeader = req.headers.authorization;
  if (!authHeader || !authHeader.startsWith('Bearer ')) {
    return null;
  }
  return authHeader.slice(7).trim();
};

const authenticate = asyncHandler(async (req, res, next) => {
  const token = extractBearerToken(req);

  if (!token) {
    throw new AppError('Akses ditolak. Token autentikasi tidak ditemukan.', 401);
  }

  const decoded = jwt.verify(token, env.jwt.secret);

  const { rows } = await db.query(
    `SELECT account_id, username, email, full_name, id, picture_url, major, faculty, role, created_at, updated_at
     FROM users
     WHERE account_id = $1`,
    [decoded.account_id]
  );

  if (rows.length === 0) {
    throw new AppError('Akun pengguna terkait token ini sudah tidak ditemukan.', 401);
  }

  req.user = rows[0];
  next();
});

const optionalAuth = asyncHandler(async (req, res, next) => {
  const token = extractBearerToken(req);
  if (!token) {
    return next();
  }

  try {
    const decoded = jwt.verify(token, env.jwt.secret);
    const { rows } = await db.query(
      `SELECT account_id, username, email, full_name, id, picture_url, major, faculty, role
       FROM users
       WHERE account_id = $1`,
      [decoded.account_id]
    );
    if (rows.length > 0) {
      req.user = rows[0];
    }
  } catch {
    // Abaikan jika token opsional tidak valid
  }
  return next();
});

const authorize = (...allowedRoles) => (req, res, next) => {
  if (!req.user) {
    return next(new AppError('Autentikasi diperlukan sebelum memeriksa izin role.', 401));
  }

  if (!allowedRoles.includes(req.user.role)) {
    return next(
      new AppError(
        `Akses ditolak. Role '${req.user.role}' tidak diizinkan mengakses resource ini (dibutuhkan: ${allowedRoles.join(', ')}).`,
        403
      )
    );
  }

  return next();
};

module.exports = {
  authenticate,
  optionalAuth,
  authorize,
};
