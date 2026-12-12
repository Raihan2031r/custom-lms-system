const { commentRepository, postRepository } = require('../repositories');
const AppError = require('../utils/AppError');
const asyncHandler = require('../utils/asyncHandler');
const { sendSuccess } = require('../utils/response');
const { isUUID } = require('../utils/validators');

const getComments = asyncHandler(async (req, res) => {
  const postId = req.params.postId || req.query.post_id;

  if (postId && !isUUID(postId)) {
    throw new AppError('Format post_id harus berupa UUID yang valid.', 400);
  }

  const comments = await commentRepository.findAll({ postId });

  return sendSuccess(res, {
    message: 'Daftar komentar berhasil diambil.',
    data: comments,
  });
});

const createComment = asyncHandler(async (req, res) => {
  const post_id = req.params.postId || req.body.post_id;
  const { content } = req.body;

  if (!post_id || !isUUID(post_id)) {
    throw new AppError('Field post_id wajib diisi dengan UUID yang valid.', 400);
  }

  const post = await postRepository.findById(post_id);
  if (!post) {
    throw new AppError('Post tidak ditemukan.', 404);
  }

  const comment = await commentRepository.create({
    post_id,
    account_id: req.user.account_id,
    content: content.trim(),
  });

  return sendSuccess(res, {
    statusCode: 201,
    message: 'Komentar berhasil ditambahkan.',
    data: comment,
  });
});

const updateComment = asyncHandler(async (req, res) => {
  const { commentId } = req.params;
  const { content } = req.body;

  const comment = await commentRepository.findById(commentId);
  if (!comment) {
    throw new AppError('Komentar tidak ditemukan.', 404);
  }

  if (comment.account_id !== req.user.account_id && req.user.role !== 'admin') {
    throw new AppError('Anda tidak memiliki izin untuk mengubah komentar ini.', 403);
  }

  const updated = await commentRepository.update(commentId, { content: content.trim() });

  return sendSuccess(res, {
    message: 'Komentar berhasil diperbarui.',
    data: updated,
  });
});

const deleteComment = asyncHandler(async (req, res) => {
  const { commentId } = req.params;

  const comment = await commentRepository.findById(commentId);
  if (!comment) {
    throw new AppError('Komentar tidak ditemukan.', 404);
  }

  const isOwner = comment.account_id === req.user.account_id;
  const isStaff = req.user.role === 'admin' || req.user.role === 'teacher';

  if (!isOwner && !isStaff) {
    throw new AppError('Anda tidak memiliki izin untuk menghapus komentar ini.', 403);
  }

  await commentRepository.remove(commentId);

  return sendSuccess(res, {
    message: 'Komentar berhasil dihapus.',
    data: comment,
  });
});

module.exports = {
  getComments,
  createComment,
  updateComment,
  deleteComment,
};
