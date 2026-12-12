const db = require('../config/db');
const AppError = require('../utils/AppError');
const asyncHandler = require('../utils/asyncHandler');
const { sendSuccess } = require('../utils/response');
const { parsePagination } = require('../utils/validators');

const getAllCourses = asyncHandler(async (req, res) => {
  const { page, limit, offset } = parsePagination(req.query);
  const { search } = req.query;

  const params = [];
  let whereClause = '';

  if (search) {
    params.push(`%${search.trim()}%`);
    whereClause = `WHERE (c.course_name ILIKE $1 OR c.course_code ILIKE $1 OR c.description ILIKE $1)`;
  }

  const countResult = await db.query(
    `SELECT COUNT(*)::int AS total FROM courses c ${whereClause}`,
    params
  );
  const total = countResult.rows[0].total;

  const dataParams = [...params, limit, offset];
  const { rows } = await db.query(
    `SELECT c.*,
            (SELECT COUNT(*)::int FROM enrollments e WHERE e.course_id = c.course_id) AS enrollment_count,
            (SELECT COUNT(*)::int FROM course_sections cs WHERE cs.course_id = c.course_id) AS section_count
     FROM courses c
     ${whereClause}
     ORDER BY c.created_at DESC
     LIMIT $${dataParams.length - 1} OFFSET $${dataParams.length}`,
    dataParams
  );

  return sendSuccess(res, {
    message: 'Daftar mata kuliah / course berhasil diambil.',
    data: rows,
    meta: {
      page,
      limit,
      total,
      totalPages: Math.ceil(total / limit),
    },
  });
});

const getMyCourses = asyncHandler(async (req, res) => {
  const { rows } = await db.query(
    `SELECT c.*, e.enrollment_id, e.enrolled_at,
            (SELECT COUNT(*)::int FROM course_sections cs WHERE cs.course_id = c.course_id) AS section_count
     FROM enrollments e
     JOIN courses c ON c.course_id = e.course_id
     WHERE e.account_id = $1
     ORDER BY e.enrolled_at DESC`,
    [req.user.account_id]
  );

  return sendSuccess(res, {
    message: 'Daftar course yang diikuti berhasil diambil.',
    data: rows,
  });
});

const getCourseById = asyncHandler(async (req, res) => {
  const { courseId } = req.params;

  const courseResult = await db.query('SELECT * FROM courses WHERE course_id = $1', [courseId]);

  if (courseResult.rows.length === 0) {
    throw new AppError('Course tidak ditemukan.', 404);
  }

  const [sectionsResult, groupsResult, enrollmentCountResult] = await Promise.all([
    db.query(
      `SELECT cs.*,
              (SELECT COUNT(*)::int FROM posts p WHERE p.section_id = cs.section_id) AS post_count
       FROM course_sections cs
       WHERE cs.course_id = $1
       ORDER BY cs.created_at ASC`,
      [courseId]
    ),
    db.query(
      `SELECT g.*,
              (SELECT COUNT(*)::int FROM group_members gm WHERE gm.group_id = g.group_id) AS member_count
       FROM groups g
       WHERE g.course_id = $1
       ORDER BY g.created_at ASC`,
      [courseId]
    ),
    db.query('SELECT COUNT(*)::int AS total FROM enrollments WHERE course_id = $1', [courseId]),
  ]);

  return sendSuccess(res, {
    message: 'Detail course berhasil diambil.',
    data: {
      ...courseResult.rows[0],
      enrollment_count: enrollmentCountResult.rows[0].total,
      sections: sectionsResult.rows,
      groups: groupsResult.rows,
    },
  });
});

const createCourse = asyncHandler(async (req, res) => {
  const { course_name, course_code, description = null, auto_enroll = true } = req.body;

  const client = await db.getClient();
  try {
    await client.query('BEGIN');

    const { rows } = await client.query(
      `INSERT INTO courses (course_name, course_code, description)
       VALUES ($1, $2, $3)
       RETURNING *`,
      [course_name.trim(), course_code.trim().toUpperCase(), description]
    );

    const course = rows[0];

    if (auto_enroll && req.user.role === 'teacher') {
      await client.query(
        'INSERT INTO enrollments (account_id, course_id) VALUES ($1, $2)',
        [req.user.account_id, course.course_id]
      );
    }

    await client.query('COMMIT');

    return sendSuccess(res, {
      statusCode: 201,
      message: 'Course baru berhasil dibuat.',
      data: course,
    });
  } catch (err) {
    await client.query('ROLLBACK');
    throw err;
  } finally {
    client.release();
  }
});

const updateCourse = asyncHandler(async (req, res) => {
  const { courseId } = req.params;
  const { course_name, course_code, description } = req.body;

  const { rows } = await db.query(
    `UPDATE courses
     SET course_name = COALESCE($1, course_name),
         course_code = COALESCE($2, course_code),
         description = COALESCE($3, description),
         updated_at = CURRENT_TIMESTAMP
     WHERE course_id = $4
     RETURNING *`,
    [
      course_name ? course_name.trim() : null,
      course_code ? course_code.trim().toUpperCase() : null,
      description !== undefined ? description : null,
      courseId,
    ]
  );

  if (rows.length === 0) {
    throw new AppError('Course tidak ditemukan.', 404);
  }

  return sendSuccess(res, {
    message: 'Course berhasil diperbarui.',
    data: rows[0],
  });
});

const deleteCourse = asyncHandler(async (req, res) => {
  const { courseId } = req.params;

  const { rows } = await db.query('DELETE FROM courses WHERE course_id = $1 RETURNING *', [
    courseId,
  ]);

  if (rows.length === 0) {
    throw new AppError('Course tidak ditemukan.', 404);
  }

  return sendSuccess(res, {
    message: 'Course beserta seluruh data terkait berhasil dihapus.',
    data: rows[0],
  });
});

module.exports = {
  getAllCourses,
  getMyCourses,
  getCourseById,
  createCourse,
  updateCourse,
  deleteCourse,
};
