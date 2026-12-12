const db = require('../config/db');
const AppError = require('../utils/AppError');
const asyncHandler = require('../utils/asyncHandler');
const { sendSuccess } = require('../utils/response');
const { isUUID } = require('../utils/validators');

const getEnrollments = asyncHandler(async (req, res) => {
  const courseId = req.params.courseId || req.query.course_id;
  const accountId = req.query.account_id;
  const role = req.query.role;

  const conditions = [];
  const params = [];

  if (courseId) {
    if (!isUUID(courseId)) {
      throw new AppError('Format course_id harus berupa UUID yang valid.', 400);
    }
    params.push(courseId);
    conditions.push(`e.course_id = $${params.length}`);
  }

  if (accountId) {
    if (!isUUID(accountId)) {
      throw new AppError('Format account_id harus berupa UUID yang valid.', 400);
    }
    params.push(accountId);
    conditions.push(`e.account_id = $${params.length}`);
  }

  if (role) {
    params.push(role);
    conditions.push(`u.role = $${params.length}`);
  }

  const whereClause = conditions.length > 0 ? `WHERE ${conditions.join(' AND ')}` : '';

  const { rows } = await db.query(
    `SELECT e.enrollment_id, e.account_id, e.course_id, e.enrolled_at,
            u.username, u.email, u.full_name, u.id AS user_identifier, u.picture_url, u.major, u.faculty, u.role,
            c.course_name, c.course_code
     FROM enrollments e
     JOIN users u ON u.account_id = e.account_id
     JOIN courses c ON c.course_id = e.course_id
     ${whereClause}
     ORDER BY e.enrolled_at DESC`,
    params
  );

  return sendSuccess(res, {
    message: 'Daftar enrollment berhasil diambil.',
    data: rows,
  });
});

const enrollUser = asyncHandler(async (req, res) => {
  const course_id = req.params.courseId || req.body.course_id;
  const targetAccountId = req.body.account_id || req.user.account_id;

  if (!course_id || !isUUID(course_id)) {
    throw new AppError('Field course_id wajib diisi dengan UUID yang valid.', 400);
  }
  if (!isUUID(targetAccountId)) {
    throw new AppError('Field account_id harus berupa UUID yang valid.', 400);
  }

  // Student hanya bisa mendaftarkan dirinya sendiri
  if (req.user.role === 'student' && targetAccountId !== req.user.account_id) {
    throw new AppError('Mahasiswa hanya dapat mendaftarkan akunnya sendiri ke dalam course.', 403);
  }

  const courseCheck = await db.query('SELECT course_id FROM courses WHERE course_id = $1', [
    course_id,
  ]);
  if (courseCheck.rows.length === 0) {
    throw new AppError('Course tidak ditemukan.', 404);
  }

  const userCheck = await db.query('SELECT account_id FROM users WHERE account_id = $1', [
    targetAccountId,
  ]);
  if (userCheck.rows.length === 0) {
    throw new AppError('Pengguna yang akan didaftarkan tidak ditemukan.', 404);
  }

  const existing = await db.query(
    'SELECT enrollment_id FROM enrollments WHERE account_id = $1 AND course_id = $2',
    [targetAccountId, course_id]
  );
  if (existing.rows.length > 0) {
    throw new AppError('Pengguna sudah terdaftar di dalam course ini.', 409);
  }

  const { rows } = await db.query(
    `INSERT INTO enrollments (account_id, course_id)
     VALUES ($1, $2)
     RETURNING *`,
    [targetAccountId, course_id]
  );

  return sendSuccess(res, {
    statusCode: 201,
    message: 'Berhasil mendaftarkan pengguna ke dalam course.',
    data: rows[0],
  });
});

const unenrollUser = asyncHandler(async (req, res) => {
  const { enrollmentId } = req.params;

  const checkResult = await db.query('SELECT * FROM enrollments WHERE enrollment_id = $1', [
    enrollmentId,
  ]);

  if (checkResult.rows.length === 0) {
    throw new AppError('Data enrollment tidak ditemukan.', 404);
  }

  const enrollment = checkResult.rows[0];

  if (req.user.role === 'student' && enrollment.account_id !== req.user.account_id) {
    throw new AppError('Anda tidak memiliki izin untuk menghapus enrollment pengguna lain.', 403);
  }

  await db.query('DELETE FROM enrollments WHERE enrollment_id = $1', [enrollmentId]);

  return sendSuccess(res, {
    message: 'Enrollment berhasil dihapus.',
    data: enrollment,
  });
});

module.exports = {
  getEnrollments,
  enrollUser,
  unenrollUser,
};
