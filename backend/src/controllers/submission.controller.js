const { submissionRepository, postRepository } = require('../repositories');
const AppError = require('../utils/AppError');
const asyncHandler = require('../utils/asyncHandler');
const { sendSuccess } = require('../utils/response');
const { isUUID } = require('../utils/validators');

const getSubmissions = asyncHandler(async (req, res) => {
  const postId = req.params.postId || req.query.post_id;
  const { account_id, course_id } = req.query;

  if (postId && !isUUID(postId)) {
    throw new AppError('Format post_id harus berupa UUID yang valid.', 400);
  }
  if (course_id && !isUUID(course_id)) {
    throw new AppError('Format course_id harus berupa UUID yang valid.', 400);
  }

  let targetAccountId = account_id;
  if (req.user.role === 'student') {
    targetAccountId = req.user.account_id;
  } else if (account_id && !isUUID(account_id)) {
    throw new AppError('Format account_id harus berupa UUID yang valid.', 400);
  }

  const submissions = await submissionRepository.findAll({
    postId,
    courseId: course_id,
    accountId: targetAccountId,
  });

  return sendSuccess(res, {
    message: 'Daftar submission berhasil diambil.',
    data: submissions,
  });
});

const getSubmissionById = asyncHandler(async (req, res) => {
  const submission = await submissionRepository.findByIdWithDetails(req.params.submissionId);

  if (!submission) {
    throw new AppError('Submission tidak ditemukan.', 404);
  }

  if (req.user.role === 'student' && submission.account_id !== req.user.account_id) {
    throw new AppError('Anda tidak memiliki izin untuk melihat submission mahasiswa lain.', 403);
  }

  return sendSuccess(res, {
    message: 'Detail submission berhasil diambil.',
    data: submission,
  });
});

const createSubmission = asyncHandler(async (req, res) => {
  const post_id = req.params.postId || req.body.post_id;
  const { file_link } = req.body;

  if (!post_id || !isUUID(post_id)) {
    throw new AppError('Field post_id wajib diisi dengan UUID yang valid.', 400);
  }

  const post = await postRepository.findById(post_id);
  if (!post) {
    throw new AppError('Post tugas tidak ditemukan.', 404);
  }

  if (post.post_type !== 'assignment') {
    throw new AppError(
      "Pengumpulan tugas (submission) hanya dapat dilakukan pada post dengan tipe 'assignment'.",
      400
    );
  }

  const submission = await submissionRepository.create({
    post_id,
    account_id: req.user.account_id,
    file_link: file_link.trim(),
  });

  return sendSuccess(res, {
    statusCode: 201,
    message: 'Tugas berhasil dikumpulkan.',
    data: submission,
  });
});

const updateSubmission = asyncHandler(async (req, res) => {
  const { submissionId } = req.params;
  const { file_link } = req.body;

  const submission = await submissionRepository.findById(submissionId);
  if (!submission) {
    throw new AppError('Submission tidak ditemukan.', 404);
  }

  if (submission.account_id !== req.user.account_id && req.user.role !== 'admin') {
    throw new AppError('Anda tidak memiliki izin untuk mengubah submission ini.', 403);
  }

  const updated = await submissionRepository.update(submissionId, {
    file_link: file_link.trim(),
  });

  return sendSuccess(res, {
    message: 'Submission berhasil diperbarui.',
    data: updated,
  });
});

const deleteSubmission = asyncHandler(async (req, res) => {
  const { submissionId } = req.params;

  const submission = await submissionRepository.findById(submissionId);
  if (!submission) {
    throw new AppError('Submission tidak ditemukan.', 404);
  }

  const isOwner = submission.account_id === req.user.account_id;
  const isStaff = req.user.role === 'admin' || req.user.role === 'teacher';

  if (!isOwner && !isStaff) {
    throw new AppError('Anda tidak memiliki izin untuk menghapus submission ini.', 403);
  }

  await submissionRepository.remove(submissionId);

  return sendSuccess(res, {
    message: 'Submission berhasil dihapus.',
    data: submission,
  });
});

module.exports = {
  getSubmissions,
  getSubmissionById,
  createSubmission,
  updateSubmission,
  deleteSubmission,
};
