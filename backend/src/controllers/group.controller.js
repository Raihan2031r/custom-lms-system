const { groupRepository, courseRepository, userRepository } = require('../repositories');
const AppError = require('../utils/AppError');
const asyncHandler = require('../utils/asyncHandler');
const { sendSuccess } = require('../utils/response');
const { isUUID } = require('../utils/validators');

const getGroups = asyncHandler(async (req, res) => {
  const { course_id } = req.query;

  if (course_id && !isUUID(course_id)) {
    throw new AppError('Format course_id harus berupa UUID yang valid.', 400);
  }

  const groups = await groupRepository.findAll({ courseId: course_id });

  return sendSuccess(res, {
    message: 'Daftar kelompok berhasil diambil.',
    data: groups,
  });
});

const getGroupById = asyncHandler(async (req, res) => {
  const group = await groupRepository.findByIdWithMembers(req.params.groupId);

  if (!group) {
    throw new AppError('Kelompok tidak ditemukan.', 404);
  }

  return sendSuccess(res, {
    message: 'Detail kelompok berhasil diambil.',
    data: group,
  });
});

const createGroup = asyncHandler(async (req, res) => {
  const { group_name, course_id } = req.body;

  const courseExists = await courseRepository.existsById(course_id);
  if (!courseExists) {
    throw new AppError('Course tidak ditemukan.', 404);
  }

  const group = await groupRepository.create({
    group_name: group_name.trim(),
    course_id,
  });

  return sendSuccess(res, {
    statusCode: 201,
    message: 'Kelompok baru berhasil dibuat.',
    data: group,
  });
});

const updateGroup = asyncHandler(async (req, res) => {
  const { group_name } = req.body;

  const updated = await groupRepository.update(req.params.groupId, {
    group_name: group_name ? group_name.trim() : null,
  });

  if (!updated) {
    throw new AppError('Kelompok tidak ditemukan.', 404);
  }

  return sendSuccess(res, {
    message: 'Kelompok berhasil diperbarui.',
    data: updated,
  });
});

const deleteGroup = asyncHandler(async (req, res) => {
  const deleted = await groupRepository.remove(req.params.groupId);

  if (!deleted) {
    throw new AppError('Kelompok tidak ditemukan.', 404);
  }

  return sendSuccess(res, {
    message: 'Kelompok berhasil dihapus.',
    data: deleted,
  });
});

const getGroupMembers = asyncHandler(async (req, res) => {
  const { groupId } = req.params;

  const groupExists = await groupRepository.existsById(groupId);
  if (!groupExists) {
    throw new AppError('Kelompok tidak ditemukan.', 404);
  }

  const members = await groupRepository.findMembersByGroupId(groupId);

  return sendSuccess(res, {
    message: 'Daftar anggota kelompok berhasil diambil.',
    data: members,
  });
});

const addGroupMember = asyncHandler(async (req, res) => {
  const { groupId } = req.params;
  const targetAccountId = req.body.account_id || req.user.account_id;

  if (!isUUID(targetAccountId)) {
    throw new AppError('Field account_id harus berupa UUID yang valid.', 400);
  }

  if (req.user.role === 'student' && targetAccountId !== req.user.account_id) {
    throw new AppError('Mahasiswa hanya dapat menambahkan dirinya sendiri ke kelompok.', 403);
  }

  const groupExists = await groupRepository.existsById(groupId);
  if (!groupExists) {
    throw new AppError('Kelompok tidak ditemukan.', 404);
  }

  const userExists = await userRepository.existsById(targetAccountId);
  if (!userExists) {
    throw new AppError('Pengguna tidak ditemukan.', 404);
  }

  const member = await groupRepository.addMember({
    group_id: groupId,
    account_id: targetAccountId,
  });

  return sendSuccess(res, {
    statusCode: 201,
    message: 'Anggota berhasil ditambahkan ke dalam kelompok.',
    data: member,
  });
});

const removeGroupMember = asyncHandler(async (req, res) => {
  const { groupId, accountId } = req.params;

  if (req.user.role === 'student' && accountId !== req.user.account_id) {
    throw new AppError('Mahasiswa hanya dapat mengeluarkan dirinya sendiri dari kelompok.', 403);
  }

  const removed = await groupRepository.removeMember({
    group_id: groupId,
    account_id: accountId,
  });

  if (!removed) {
    throw new AppError('Anggota tidak ditemukan di dalam kelompok ini.', 404);
  }

  return sendSuccess(res, {
    message: 'Anggota berhasil dikeluarkan dari kelompok.',
    data: removed,
  });
});

module.exports = {
  getGroups,
  getGroupById,
  createGroup,
  updateGroup,
  deleteGroup,
  getGroupMembers,
  addGroupMember,
  removeGroupMember,
};
