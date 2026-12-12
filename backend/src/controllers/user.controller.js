const bcrypt = require('bcryptjs');
const { userRepository } = require('../repositories');
const AppError = require('../utils/AppError');
const asyncHandler = require('../utils/asyncHandler');
const { sendSuccess } = require('../utils/response');
const { parsePagination } = require('../utils/validators');

const getAllUsers = asyncHandler(async (req, res) => {
  const { page, limit, offset } = parsePagination(req.query);
  const { role, major, faculty, search } = req.query;

  const { rows, total } = await userRepository.findAll({
    role,
    major,
    faculty,
    search,
    limit,
    offset,
  });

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
  const user = await userRepository.findById(req.params.accountId);

  if (!user) {
    throw new AppError('Pengguna tidak ditemukan.', 404);
  }

  return sendSuccess(res, {
    message: 'Detail pengguna berhasil diambil.',
    data: user,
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

  const user = await userRepository.create({
    username: username.trim(),
    email: email.trim().toLowerCase(),
    full_name: full_name.trim(),
    id: id.trim(),
    picture_url,
    major,
    faculty,
    role,
    password: hashedPassword,
  });

  return sendSuccess(res, {
    statusCode: 201,
    message: 'Pengguna baru berhasil ditambahkan.',
    data: user,
  });
});

const updateUser = asyncHandler(async (req, res) => {
  const { accountId } = req.params;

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

  const updated = await userRepository.update(accountId, {
    username: username ? username.trim() : null,
    email: email ? email.trim().toLowerCase() : null,
    full_name: full_name ? full_name.trim() : null,
    id: id ? id.trim() : null,
    picture_url: picture_url !== undefined ? picture_url : null,
    major: major !== undefined ? major : null,
    faculty: faculty !== undefined ? faculty : null,
    role: role || null,
    password: hashedPassword,
  });

  if (!updated) {
    throw new AppError('Pengguna tidak ditemukan.', 404);
  }

  return sendSuccess(res, {
    message: 'Data pengguna berhasil diperbarui.',
    data: updated,
  });
});

const deleteUser = asyncHandler(async (req, res) => {
  const deleted = await userRepository.remove(req.params.accountId);

  if (!deleted) {
    throw new AppError('Pengguna tidak ditemukan.', 404);
  }

  return sendSuccess(res, {
    message: 'Pengguna berhasil dihapus.',
    data: deleted,
  });
});

module.exports = {
  getAllUsers,
  getUserById,
  createUser,
  updateUser,
  deleteUser,
};
