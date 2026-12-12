const db = require('../config/db');
const AppError = require('../utils/AppError');
const asyncHandler = require('../utils/asyncHandler');
const { sendSuccess } = require('../utils/response');
const { isUUID } = require('../utils/validators');

const getComments = asyncHandler(async (req, res) => {
  const postId = req.params.postId || req.query.post_id;
  const params = [];
  let whereClause = '';

  if (postId) {
    if (!isUUID(postId)) {
      throw new AppError('Format post_id harus berupa UUID yang valid.', 400);
    }
    params.push(postId);
    whereClause = 'WHERE cm.post_id = $1';
  }

  const { rows } = await db.query(
    `SELECT cm.*, u.full_name, u.username, u.role, u.picture_url
     FROM comments cm
     LEFT JOIN users u ON u.account_id = cm.account_id
     ${whereClause}
     ORDER BY cm.created_at ASC`,
    params
  );

  return sendSuccess(res, {
    message: 'Daftar komentar berhasil diambil.',
    data: rows,
  });
});

const createComment = asyncHandler(async (req, res) => {
  const post_id = req.params.postId || req.body.post_id;
  const { content } = req.body;

  if (!post_id || !isUUID(post_id)) {
    throw new AppError('Field post_id wajib diisi dengan UUID yang valid.', 400);
  }

  const postCheck = await db.query('SELECT post_id FROM posts WHERE post_id = $1', [post_id]);
  if (postCheck.rows.length === 0) {
    throw new AppError('Post tidak ditemukan.', 404);
  }

  const { rows } = await db.query(
    `INSERT INTO comments (post_id, account_id, content)
     VALUES ($1, $2, $3)
     RETURNING *`,
    [post_id, req.user.account_id, content.trim()]
  );

  return sendSuccess(res, {
    statusCode: 201,
    message: 'Komentar berhasil ditambahkan.',
    data: rows[0],
  });
});

const updateComment = asyncHandler(async (req, res) => {
  const { commentId } = req.params;
  const { content } = req.body;

  const existing = await db.query('SELECT * FROM comments WHERE comment_id = $1', [commentId]);
  if (existing.rows.length === 0) {
    throw new AppError('Komentar tidak ditemukan.', 404);
  }

  const comment = existing.rows[0];
  if (comment.account_id !== req.user.account_id && req.user.role !== 'admin') {
    throw new AppError('Anda tidak memiliki izin untuk mengubah komentar ini.', 403);
  }

  const { rows } = await db.query(
    `UPDATE comments
     SET content = $1,
         updated_at = CURRENT_TIMESTAMP
     WHERE comment_id = $2
     RETURNING *`,
    [content.trim(), commentId]
  );

  return sendSuccess(res, {
    message: 'Komentar berhasil diperbarui.',
    data: rows[0],
  });
});

const deleteComment = asyncHandler(async (req, res) => {
  const { commentId } = req.params;

  const existing = await db.query('SELECT * FROM comments WHERE comment_id = $1', [commentId]);
  if (existing.rows.length === 0) {
    throw new AppError('Komentar tidak ditemukan.', 404);
  }

  const comment = existing.rows[0];
  const isOwner = comment.account_id === req.user.account_id;
  const isStaff = req.user.role === 'admin' || req.user.role === 'teacher';

  if (!isOwner && !isStaff) {
    throw new AppError('Anda tidak memiliki izin untuk menghapus komentar ini.', 403);
  }

  await db.query('DELETE FROM comments WHERE comment_id = $1', [commentId]);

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
