const db = require('../config/db');
const AppError = require('../utils/AppError');
const asyncHandler = require('../utils/asyncHandler');
const { sendSuccess } = require('../utils/response');
const { isUUID } = require('../utils/validators');

const getSections = asyncHandler(async (req, res) => {
  const courseId = req.params.courseId || req.query.course_id;
  const params = [];
  let whereClause = '';

  if (courseId) {
    if (!isUUID(courseId)) {
      throw new AppError('Format course_id harus berupa UUID yang valid.', 400);
    }
    params.push(courseId);
    whereClause = 'WHERE cs.course_id = $1';
  }

  const { rows } = await db.query(
    `SELECT cs.*, c.course_name, c.course_code,
            (SELECT COUNT(*)::int FROM posts p WHERE p.section_id = cs.section_id) AS post_count
     FROM course_sections cs
     JOIN courses c ON c.course_id = cs.course_id
     ${whereClause}
     ORDER BY cs.created_at ASC`,
    params
  );

  return sendSuccess(res, {
    message: 'Daftar section berhasil diambil.',
    data: rows,
  });
});

const getSectionById = asyncHandler(async (req, res) => {
  const { sectionId } = req.params;

  const sectionResult = await db.query(
    `SELECT cs.*, c.course_name, c.course_code
     FROM course_sections cs
     JOIN courses c ON c.course_id = cs.course_id
     WHERE cs.section_id = $1`,
    [sectionId]
  );

  if (sectionResult.rows.length === 0) {
    throw new AppError('Section tidak ditemukan.', 404);
  }

  const postsResult = await db.query(
    `SELECT p.*, u.full_name AS author_name, u.username AS author_username, u.role AS author_role, u.picture_url AS author_picture,
            (SELECT COUNT(*)::int FROM comments cm WHERE cm.post_id = p.post_id) AS comment_count
     FROM posts p
     LEFT JOIN users u ON u.account_id = p.account_id
     WHERE p.section_id = $1
     ORDER BY p.created_at DESC`,
    [sectionId]
  );

  return sendSuccess(res, {
    message: 'Detail section berhasil diambil.',
    data: {
      ...sectionResult.rows[0],
      posts: postsResult.rows,
    },
  });
});

const createSection = asyncHandler(async (req, res) => {
  const course_id = req.params.courseId || req.body.course_id;
  const { section_name } = req.body;

  if (!course_id || !isUUID(course_id)) {
    throw new AppError('Field course_id wajib diisi dengan UUID yang valid.', 400);
  }

  const courseCheck = await db.query('SELECT course_id FROM courses WHERE course_id = $1', [
    course_id,
  ]);
  if (courseCheck.rows.length === 0) {
    throw new AppError('Course tidak ditemukan.', 404);
  }

  const { rows } = await db.query(
    `INSERT INTO course_sections (course_id, section_name)
     VALUES ($1, $2)
     RETURNING *`,
    [course_id, section_name.trim()]
  );

  return sendSuccess(res, {
    statusCode: 201,
    message: 'Section baru berhasil dibuat.',
    data: rows[0],
  });
});

const updateSection = asyncHandler(async (req, res) => {
  const { sectionId } = req.params;
  const { section_name } = req.body;

  const { rows } = await db.query(
    `UPDATE course_sections
     SET section_name = COALESCE($1, section_name),
         updated_at = CURRENT_TIMESTAMP
     WHERE section_id = $2
     RETURNING *`,
    [section_name ? section_name.trim() : null, sectionId]
  );

  if (rows.length === 0) {
    throw new AppError('Section tidak ditemukan.', 404);
  }

  return sendSuccess(res, {
    message: 'Section berhasil diperbarui.',
    data: rows[0],
  });
});

const deleteSection = asyncHandler(async (req, res) => {
  const { sectionId } = req.params;

  const { rows } = await db.query(
    'DELETE FROM course_sections WHERE section_id = $1 RETURNING *',
    [sectionId]
  );

  if (rows.length === 0) {
    throw new AppError('Section tidak ditemukan.', 404);
  }

  return sendSuccess(res, {
    message: 'Section berhasil dihapus.',
    data: rows[0],
  });
});

module.exports = {
  getSections,
  getSectionById,
  createSection,
  updateSection,
  deleteSection,
};
