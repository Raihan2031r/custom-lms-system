const { postRepository, sectionRepository } = require('../repositories');
const AppError = require('../utils/AppError');
const asyncHandler = require('../utils/asyncHandler');
const { sendSuccess } = require('../utils/response');
const { isUUID, parsePagination } = require('../utils/validators');

const getPosts = asyncHandler(async (req, res) => {
  const { page, limit, offset } = parsePagination(req.query);
  const { section_id, course_id, post_type, search } = req.query;

  if (section_id && !isUUID(section_id)) {
    throw new AppError('Format section_id harus berupa UUID yang valid.', 400);
  }
  if (course_id && !isUUID(course_id)) {
    throw new AppError('Format course_id harus berupa UUID yang valid.', 400);
  }

  const { rows, total } = await postRepository.findAll({
    sectionId: section_id,
    courseId: course_id,
    postType: post_type,
    search,
    limit,
    offset,
  });

  return sendSuccess(res, {
    message: 'Daftar post berhasil diambil.',
    data: rows,
    meta: {
      page,
      limit,
      total,
      totalPages: Math.ceil(total / limit),
    },
  });
});

const getPostById = asyncHandler(async (req, res) => {
  const post = await postRepository.findByIdWithComments(req.params.postId);

  if (!post) {
    throw new AppError('Post tidak ditemukan.', 404);
  }

  return sendSuccess(res, {
    message: 'Detail post berhasil diambil.',
    data: post,
  });
});

const createPost = asyncHandler(async (req, res) => {
  const { section_id, title, content, post_type, attachment_link = null } = req.body;

  if (req.user.role === 'student' && post_type !== 'discussion') {
    throw new AppError("Mahasiswa hanya diizinkan membuat post dengan tipe 'discussion'.", 403);
  }

  const sectionExists = await sectionRepository.existsById(section_id);
  if (!sectionExists) {
    throw new AppError('Section tujuan tidak ditemukan.', 404);
  }

  const post = await postRepository.create({
    account_id: req.user.account_id,
    section_id,
    title: title.trim(),
    content: content.trim(),
    post_type,
    attachment_link,
  });

  return sendSuccess(res, {
    statusCode: 201,
    message: 'Post berhasil dibuat.',
    data: post,
  });
});

const updatePost = asyncHandler(async (req, res) => {
  const { postId } = req.params;
  const { title, content, post_type, attachment_link } = req.body;

  const post = await postRepository.findById(postId);
  if (!post) {
    throw new AppError('Post tidak ditemukan.', 404);
  }

  const isOwner = post.account_id === req.user.account_id;
  const isStaff = req.user.role === 'admin' || req.user.role === 'teacher';

  if (!isOwner && !isStaff) {
    throw new AppError('Anda tidak memiliki izin untuk mengubah post ini.', 403);
  }

  if (req.user.role === 'student' && post_type && post_type !== 'discussion') {
    throw new AppError("Mahasiswa tidak dapat mengubah tipe post selain 'discussion'.", 403);
  }

  const updated = await postRepository.update(postId, {
    title: title ? title.trim() : null,
    content: content ? content.trim() : null,
    post_type: post_type || null,
    attachment_link: attachment_link !== undefined ? attachment_link : null,
  });

  return sendSuccess(res, {
    message: 'Post berhasil diperbarui.',
    data: updated,
  });
});

const deletePost = asyncHandler(async (req, res) => {
  const { postId } = req.params;

  const post = await postRepository.findById(postId);
  if (!post) {
    throw new AppError('Post tidak ditemukan.', 404);
  }

  const isOwner = post.account_id === req.user.account_id;
  const isStaff = req.user.role === 'admin' || req.user.role === 'teacher';

  if (!isOwner && !isStaff) {
    throw new AppError('Anda tidak memiliki izin untuk menghapus post ini.', 403);
  }

  await postRepository.remove(postId);

  return sendSuccess(res, {
    message: 'Post berhasil dihapus.',
    data: post,
  });
});

module.exports = {
  getPosts,
  getPostById,
  createPost,
  updatePost,
  deletePost,
};
