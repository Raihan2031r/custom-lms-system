const db = require('../config/db');
const AppError = require('../utils/AppError');
const asyncHandler = require('../utils/asyncHandler');
const { sendSuccess } = require('../utils/response');
const { isUUID, parsePagination } = require('../utils/validators');

const getPosts = asyncHandler(async (req, res) => {
  const { page, limit, offset } = parsePagination(req.query);
  const { section_id, course_id, post_type, search } = req.query;

  const conditions = [];
  const params = [];

  if (section_id) {
    if (!isUUID(section_id)) {
      throw new AppError('Format section_id harus berupa UUID yang valid.', 400);
    }
    params.push(section_id);
    conditions.push(`p.section_id = $${params.length}`);
  }

  if (course_id) {
    if (!isUUID(course_id)) {
      throw new AppError('Format course_id harus berupa UUID yang valid.', 400);
    }
    params.push(course_id);
    conditions.push(`cs.course_id = $${params.length}`);
  }

  if (post_type) {
    params.push(post_type);
    conditions.push(`p.post_type = $${params.length}`);
  }

  if (search) {
    params.push(`%${search.trim()}%`);
    const idx = params.length;
    conditions.push(`(p.title ILIKE $${idx} OR p.content ILIKE $${idx})`);
  }

  const whereClause = conditions.length > 0 ? `WHERE ${conditions.join(' AND ')}` : '';

  const countResult = await db.query(
    `SELECT COUNT(*)::int AS total
     FROM posts p
     JOIN course_sections cs ON cs.section_id = p.section_id
     ${whereClause}`,
    params
  );
  const total = countResult.rows[0].total;

  const dataParams = [...params, limit, offset];
  const { rows } = await db.query(
    `SELECT p.*,
            cs.section_name, cs.course_id,
            c.course_name, c.course_code,
            u.full_name AS author_name, u.username AS author_username, u.role AS author_role, u.picture_url AS author_picture,
            (SELECT COUNT(*)::int FROM comments cm WHERE cm.post_id = p.post_id) AS comment_count,
            (SELECT COUNT(*)::int FROM submissions sb WHERE sb.post_id = p.post_id) AS submission_count
     FROM posts p
     JOIN course_sections cs ON cs.section_id = p.section_id
     JOIN courses c ON c.course_id = cs.course_id
     LEFT JOIN users u ON u.account_id = p.account_id
     ${whereClause}
     ORDER BY p.created_at DESC
     LIMIT $${dataParams.length - 1} OFFSET $${dataParams.length}`,
    dataParams
  );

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
  const { postId } = req.params;

  const postResult = await db.query(
    `SELECT p.*,
            cs.section_name, cs.course_id,
            c.course_name, c.course_code,
            u.full_name AS author_name, u.username AS author_username, u.role AS author_role, u.picture_url AS author_picture
     FROM posts p
     JOIN course_sections cs ON cs.section_id = p.section_id
     JOIN courses c ON c.course_id = cs.course_id
     LEFT JOIN users u ON u.account_id = p.account_id
     WHERE p.post_id = $1`,
    [postId]
  );

  if (postResult.rows.length === 0) {
    throw new AppError('Post tidak ditemukan.', 404);
  }

  const commentsResult = await db.query(
    `SELECT cm.*, u.full_name, u.username, u.role, u.picture_url
     FROM comments cm
     LEFT JOIN users u ON u.account_id = cm.account_id
     WHERE cm.post_id = $1
     ORDER BY cm.created_at ASC`,
    [postId]
  );

  return sendSuccess(res, {
    message: 'Detail post berhasil diambil.',
    data: {
      ...postResult.rows[0],
      comments: commentsResult.rows,
    },
  });
});

const createPost = asyncHandler(async (req, res) => {
  const { section_id, title, content, post_type, attachment_link = null } = req.body;

  if (req.user.role === 'student' && post_type !== 'discussion') {
    throw new AppError(
      "Mahasiswa hanya diizinkan membuat post dengan tipe 'discussion'.",
      403
    );
  }

  const sectionCheck = await db.query(
    'SELECT section_id FROM course_sections WHERE section_id = $1',
    [section_id]
  );
  if (sectionCheck.rows.length === 0) {
    throw new AppError('Section tujuan tidak ditemukan.', 404);
  }

  const { rows } = await db.query(
    `INSERT INTO posts (account_id, section_id, title, content, post_type, attachment_link)
     VALUES ($1, $2, $3, $4, $5, $6)
     RETURNING *`,
    [req.user.account_id, section_id, title.trim(), content.trim(), post_type, attachment_link]
  );

  return sendSuccess(res, {
    statusCode: 201,
    message: 'Post berhasil dibuat.',
    data: rows[0],
  });
});

const updatePost = asyncHandler(async (req, res) => {
  const { postId } = req.params;
  const { title, content, post_type, attachment_link } = req.body;

  const existingResult = await db.query('SELECT * FROM posts WHERE post_id = $1', [postId]);
  if (existingResult.rows.length === 0) {
    throw new AppError('Post tidak ditemukan.', 404);
  }

  const post = existingResult.rows[0];
  const isOwner = post.account_id === req.user.account_id;
  const isStaff = req.user.role === 'admin' || req.user.role === 'teacher';

  if (!isOwner && !isStaff) {
    throw new AppError('Anda tidak memiliki izin untuk mengubah post ini.', 403);
  }

  if (req.user.role === 'student' && post_type && post_type !== 'discussion') {
    throw new AppError("Mahasiswa tidak dapat mengubah tipe post selain 'discussion'.", 403);
  }

  const { rows } = await db.query(
    `UPDATE posts
     SET title = COALESCE($1, title),
         content = COALESCE($2, content),
         post_type = COALESCE($3, post_type),
         attachment_link = COALESCE($4, attachment_link),
         updated_at = CURRENT_TIMESTAMP
     WHERE post_id = $5
     RETURNING *`,
    [
      title ? title.trim() : null,
      content ? content.trim() : null,
      post_type || null,
      attachment_link !== undefined ? attachment_link : null,
      postId,
    ]
  );

  return sendSuccess(res, {
    message: 'Post berhasil diperbarui.',
    data: rows[0],
  });
});

const deletePost = asyncHandler(async (req, res) => {
  const { postId } = req.params;

  const existingResult = await db.query('SELECT * FROM posts WHERE post_id = $1', [postId]);
  if (existingResult.rows.length === 0) {
    throw new AppError('Post tidak ditemukan.', 404);
  }

  const post = existingResult.rows[0];
  const isOwner = post.account_id === req.user.account_id;
  const isStaff = req.user.role === 'admin' || req.user.role === 'teacher';

  if (!isOwner && !isStaff) {
    throw new AppError('Anda tidak memiliki izin untuk menghapus post ini.', 403);
  }

  await db.query('DELETE FROM posts WHERE post_id = $1', [postId]);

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
