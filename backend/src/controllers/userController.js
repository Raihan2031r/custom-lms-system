const bcrypt = require('bcryptjs');
const db = require('../config/db');
const AppError = require('../utils/AppError');
const asyncHandler = require('../utils/asyncHandler');
const { sendSuccess } = require('../utils/response');
const { parsePagination } = require('../utils/validators');

const USER_PUBLIC_FIELDS = `
  account_id, username, email, full_name, id, picture_url,
  major, faculty, role, created_at, updated_at
`;

const getAllUsers = asyncHandler(async (req, res) => {
  const { page, limit, offset } = parsePagination(req.query);
  const { role, major, faculty, search } = req.query;

  const conditions = [];
  const params = [];

  if (role) {
    params.push(role);
    conditions.push(`role = $${params.length}`);
  }
  if (major) {
    params.push(major);
    conditions.push(`LOWER(major) = LOWER($${params.length})`);
  }
  if (faculty) {
    params.push(faculty);
    conditions.push(`LOWER(faculty) = LOWER($${params.length})`);
  }
  if (search) {
    params.push(`%${search.trim()}%`);
    const idx = params.length;
    conditions.push(
      `(full_name ILIKE $${idx} OR username ILIKE $${idx} OR email ILIKE $${idx} OR id ILIKE $${idx})`
    );
  }

  const whereClause = conditions.length > 0 ? `WHERE ${conditions.join(' AND ')}` : '';

  const countResult = await db.query(
    `SELECT COUNT(*)::int AS total FROM users ${whereClause}`,
    params
  );
  const total = countResult.rows[0].total;

  const dataParams = [...params, limit, offset];
  const { rows } = await db.query(
    `SELECT ${USER_PUBLIC_FIELDS}
     FROM users
     ${whereClause}
     ORDER BY created_at DESC
     LIMIT $${dataParams.length - 1} OFFSET $${dataParams.length}`,
    dataParams
  );

  return sendSuccess(res, {
    message: 'Daftar pengguna berhasil diambil.',
    data: rows,
    meta: {
      page,
      limit,
      total,
      totalPages: Math.ceil(total / limit),
    },
  });
});

const getUserById = asyncHandler(async (req, res) => {
  const { accountId } = req.params;

  const { rows } = await db.query(
    `SELECT ${USER_PUBLIC_FIELDS} FROM users WHERE account_id = $1`,
    [accountId]
  );

  if (rows.length === 0) {
    throw new AppError('Pengguna tidak ditemukan.', 404);
  }

  return sendSuccess(res, {
    message: 'Detail pengguna berhasil diambil.',
    data: rows[0],
  });
});

const createUser = asyncHandler(async (req, res) => {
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

  return sendSuccess(res, {
    statusCode: 201,
    message: 'Pengguna baru berhasil ditambahkan.',
    data: rows[0],
  });
});

const updateUser = asyncHandler(async (req, res) => {
  const { accountId } = req.params;

  // Hanya admin atau pemilik akun sendiri yang dapat mengubah data
  if (req.user.role !== 'admin' && req.user.account_id !== accountId) {
    throw new AppError('Anda tidak memiliki izin untuk mengubah akun pengguna lain.', 403);
  }

  const { username, email, full_name, id, picture_url, major, faculty, role, password } = req.body;

  if (role && req.user.role !== 'admin') {
    throw new AppError('Hanya admin yang dapat mengubah role pengguna.', 403);
  }

  let hashedPassword = null;
  if (password) {
    if (password.length < 6) {
      throw new AppError('Password minimal 6 karakter.', 400);
    }
    hashedPassword = await bcrypt.hash(password, 10);
  }

  const { rows } = await db.query(
    `UPDATE users
     SET username = COALESCE($1, username),
         email = COALESCE($2, email),
         full_name = COALESCE($3, full_name),
         id = COALESCE($4, id),
         picture_url = COALESCE($5, picture_url),
         major = COALESCE($6, major),
         faculty = COALESCE($7, faculty),
         role = COALESCE($8, role),
         password = COALESCE($9, password),
         updated_at = CURRENT_TIMESTAMP
     WHERE account_id = $10
     RETURNING ${USER_PUBLIC_FIELDS}`,
    [
      username ? username.trim() : null,
      email ? email.trim().toLowerCase() : null,
      full_name ? full_name.trim() : null,
      id ? id.trim() : null,
      picture_url !== undefined ? picture_url : null,
      major !== undefined ? major : null,
      faculty !== undefined ? faculty : null,
      role || null,
      hashedPassword,
      accountId,
    ]
  );

  if (rows.length === 0) {
    throw new AppError('Pengguna tidak ditemukan.', 404);
  }

  return sendSuccess(res, {
    message: 'Data pengguna berhasil diperbarui.',
    data: rows[0],
  });
});

const deleteUser = asyncHandler(async (req, res) => {
  const { accountId } = req.params;

  const { rows } = await db.query(
    'DELETE FROM users WHERE account_id = $1 RETURNING account_id, username, email',
    [accountId]
  );

  if (rows.length === 0) {
    throw new AppError('Pengguna tidak ditemukan.', 404);
  }

  return sendSuccess(res, {
    message: 'Pengguna berhasil dihapus.',
    data: rows[0],
  });
});

module.exports = {
  getAllUsers,
  getUserById,
  createUser,
  updateUser,
  deleteUser,
};
