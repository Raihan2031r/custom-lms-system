const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const db = require('../config/db');
const env = require('../config/env');
const AppError = require('../utils/AppError');
const asyncHandler = require('../utils/asyncHandler');
const { sendSuccess } = require('../utils/response');

const USER_PUBLIC_FIELDS = `
  account_id, username, email, full_name, id, picture_url,
  major, faculty, role, created_at, updated_at
`;

const signToken = (user) =>
  jwt.sign(
    {
      account_id: user.account_id,
      username: user.username,
      role: user.role,
    },
    env.jwt.secret,
    { expiresIn: env.jwt.expiresIn }
  );

const register = asyncHandler(async (req, res) => {
  const {
    username,
    email,
    full_name,
    id,
    password,
    picture_url = null,
    major = null,
    faculty = null,
    role = 'student',
  } = req.body;

  const hashedPassword = await bcrypt.hash(password, 10);

  const { rows } = await db.query(
    `INSERT INTO users (username, email, full_name, id, picture_url, major, faculty, role, password)
     VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9)
     RETURNING ${USER_PUBLIC_FIELDS}`,
    [
      username.trim(),
      email.trim().toLowerCase(),
      full_name.trim(),
      id.trim(),
      picture_url,
      major,
      faculty,
      role,
      hashedPassword,
    ]
  );

  const user = rows[0];
  const token = signToken(user);

  return sendSuccess(res, {
    statusCode: 201,
    message: 'Registrasi akun berhasil.',
    data: { user, token },
  });
});

const login = asyncHandler(async (req, res) => {
  const { identifier, email, username, password } = req.body;
  const loginKey = (identifier || email || username || '').trim();

  if (!loginKey || !password) {
    throw new AppError('Email/username dan password wajib diisi.', 400);
  }

  const { rows } = await db.query(
    `SELECT * FROM users WHERE LOWER(email) = LOWER($1) OR username = $1 LIMIT 1`,
    [loginKey]
  );

  if (rows.length === 0) {
    throw new AppError('Kredensial login tidak valid (akun tidak ditemukan atau password salah).', 401);
  }

  const userRecord = rows[0];
  const isPasswordMatch = await bcrypt.compare(password, userRecord.password);

  if (!isPasswordMatch) {
    throw new AppError('Kredensial login tidak valid (akun tidak ditemukan atau password salah).', 401);
  }

  const { password: _removed, ...user } = userRecord;
  const token = signToken(user);

  return sendSuccess(res, {
    message: 'Login berhasil.',
    data: { user, token },
  });
});

const getMe = asyncHandler(async (req, res) => {
  return sendSuccess(res, {
    message: 'Data profil pengguna berhasil diambil.',
    data: req.user,
  });
});

const updateProfile = asyncHandler(async (req, res) => {
  const { username, email, full_name, picture_url, major, faculty } = req.body;

  const { rows } = await db.query(
    `UPDATE users
     SET username = COALESCE($1, username),
         email = COALESCE($2, email),
         full_name = COALESCE($3, full_name),
         picture_url = COALESCE($4, picture_url),
         major = COALESCE($5, major),
         faculty = COALESCE($6, faculty),
         updated_at = CURRENT_TIMESTAMP
     WHERE account_id = $7
     RETURNING ${USER_PUBLIC_FIELDS}`,
    [
      username ? username.trim() : null,
      email ? email.trim().toLowerCase() : null,
      full_name ? full_name.trim() : null,
      picture_url !== undefined ? picture_url : null,
      major !== undefined ? major : null,
      faculty !== undefined ? faculty : null,
      req.user.account_id,
    ]
  );

  return sendSuccess(res, {
    message: 'Profil berhasil diperbarui.',
    data: rows[0],
  });
});

const changePassword = asyncHandler(async (req, res) => {
  const { current_password, new_password } = req.body;

  const { rows } = await db.query('SELECT password FROM users WHERE account_id = $1', [
    req.user.account_id,
  ]);

  if (rows.length === 0) {
    throw new AppError('Akun pengguna tidak ditemukan.', 404);
  }

  const isMatch = await bcrypt.compare(current_password, rows[0].password);
  if (!isMatch) {
    throw new AppError('Password saat ini tidak sesuai.', 400);
  }

  const hashedNewPassword = await bcrypt.hash(new_password, 10);

  await db.query(
    'UPDATE users SET password = $1, updated_at = CURRENT_TIMESTAMP WHERE account_id = $2',
    [hashedNewPassword, req.user.account_id]
  );

  return sendSuccess(res, {
    message: 'Password berhasil diperbarui.',
  });
});

module.exports = {
  register,
  login,
  getMe,
  updateProfile,
  changePassword,
};
