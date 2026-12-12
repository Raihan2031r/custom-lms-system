const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const env = require('../config/env');
const { User } = require('../models');
const { userRepository } = require('../repositories');
const AppError = require('../utils/AppError');
const asyncHandler = require('../utils/asyncHandler');
const { sendSuccess } = require('../utils/response');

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

  const userRecord = await userRepository.findByEmailOrUsernameWithPassword(loginKey);

  if (!userRecord) {
    throw new AppError('Kredensial login tidak valid (akun tidak ditemukan atau password salah).', 401);
  }

  const isPasswordMatch = await bcrypt.compare(password, userRecord.password);

  if (!isPasswordMatch) {
    throw new AppError('Kredensial login tidak valid (akun tidak ditemukan atau password salah).', 401);
  }

  const user = User.fromRow(userRecord);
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

  const updatedUser = await userRepository.update(req.user.account_id, {
    username: username ? username.trim() : null,
    email: email ? email.trim().toLowerCase() : null,
    full_name: full_name ? full_name.trim() : null,
    picture_url: picture_url !== undefined ? picture_url : null,
    major: major !== undefined ? major : null,
    faculty: faculty !== undefined ? faculty : null,
  });

  return sendSuccess(res, {
    message: 'Profil berhasil diperbarui.',
    data: updatedUser,
  });
});

const changePassword = asyncHandler(async (req, res) => {
  const { current_password, new_password } = req.body;

  const currentHash = await userRepository.findPasswordById(req.user.account_id);
  if (!currentHash) {
    throw new AppError('Akun pengguna tidak ditemukan.', 404);
  }

  const isMatch = await bcrypt.compare(current_password, currentHash);
  if (!isMatch) {
    throw new AppError('Password saat ini tidak sesuai.', 400);
  }

  const hashedNewPassword = await bcrypt.hash(new_password, 10);
  await userRepository.updatePassword(req.user.account_id, hashedNewPassword);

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
