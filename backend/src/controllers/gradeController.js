const db = require('../config/db');
const AppError = require('../utils/AppError');
const asyncHandler = require('../utils/asyncHandler');
const { sendSuccess } = require('../utils/response');
const { isUUID } = require('../utils/validators');

const getGrades = asyncHandler(async (req, res) => {
  const { submission_id, post_id, account_id, course_id } = req.query;

  const conditions = [];
  const params = [];

  if (submission_id) {
    if (!isUUID(submission_id)) {
      throw new AppError('Format submission_id harus berupa UUID yang valid.', 400);
    }
    params.push(submission_id);
    conditions.push(`g.submission_id = $${params.length}`);
  }

  if (post_id) {
    if (!isUUID(post_id)) {
      throw new AppError('Format post_id harus berupa UUID yang valid.', 400);
    }
    params.push(post_id);
    conditions.push(`s.post_id = $${params.length}`);
  }

  if (course_id) {
    if (!isUUID(course_id)) {
      throw new AppError('Format course_id harus berupa UUID yang valid.', 400);
    }
    params.push(course_id);
    conditions.push(`cs.course_id = $${params.length}`);
  }

  if (req.user.role === 'student') {
    params.push(req.user.account_id);
    conditions.push(`s.account_id = $${params.length}`);
  } else if (account_id) {
    if (!isUUID(account_id)) {
      throw new AppError('Format account_id harus berupa UUID yang valid.', 400);
    }
    params.push(account_id);
    conditions.push(`s.account_id = $${params.length}`);
  }

  const whereClause = conditions.length > 0 ? `WHERE ${conditions.join(' AND ')}` : '';

  const { rows } = await db.query(
    `SELECT g.*,
            s.post_id, s.account_id, s.file_link, s.submitted_at,
            p.title AS assignment_title,
            cs.course_id, c.course_name, c.course_code,
            u.full_name AS student_name, u.username AS student_username, u.id AS student_identifier
     FROM grades g
     JOIN submissions s ON s.submission_id = g.submission_id
     JOIN posts p ON p.post_id = s.post_id
     JOIN course_sections cs ON cs.section_id = p.section_id
     JOIN courses c ON c.course_id = cs.course_id
     JOIN users u ON u.account_id = s.account_id
     ${whereClause}
     ORDER BY g.graded_at DESC`,
    params
  );

  return sendSuccess(res, {
    message: 'Daftar nilai berhasil diambil.',
    data: rows,
  });
});

const getGradeById = asyncHandler(async (req, res) => {
  const { gradeId } = req.params;

  const { rows } = await db.query(
    `SELECT g.*,
            s.post_id, s.account_id, s.file_link, s.submitted_at,
            p.title AS assignment_title,
            u.full_name AS student_name, u.username AS student_username, u.id AS student_identifier
     FROM grades g
     JOIN submissions s ON s.submission_id = g.submission_id
     JOIN posts p ON p.post_id = s.post_id
     JOIN users u ON u.account_id = s.account_id
     WHERE g.grade_id = $1`,
    [gradeId]
  );

  if (rows.length === 0) {
    throw new AppError('Data nilai tidak ditemukan.', 404);
  }

  const gradeRecord = rows[0];
  if (req.user.role === 'student' && gradeRecord.account_id !== req.user.account_id) {
    throw new AppError('Anda tidak memiliki izin untuk melihat nilai mahasiswa lain.', 403);
  }

  return sendSuccess(res, {
    message: 'Detail nilai berhasil diambil.',
    data: gradeRecord,
  });
});

const createGrade = asyncHandler(async (req, res) => {
  const { submission_id, grade, comment = null } = req.body;

  const submissionCheck = await db.query(
    'SELECT submission_id FROM submissions WHERE submission_id = $1',
    [submission_id]
  );
  if (submissionCheck.rows.length === 0) {
    throw new AppError('Submission yang akan dinilai tidak ditemukan.', 404);
  }

  const existingGrade = await db.query(
    'SELECT grade_id FROM grades WHERE submission_id = $1',
    [submission_id]
  );
  if (existingGrade.rows.length > 0) {
    throw new AppError(
      `Submission ini sudah memiliki nilai (grade_id: ${existingGrade.rows[0].grade_id}). Gunakan PUT /api/grades/${existingGrade.rows[0].grade_id} untuk memperbarui nilai.`,
      409
    );
  }

  const { rows } = await db.query(
    `INSERT INTO grades (submission_id, grade, comment)
     VALUES ($1, $2, $3)
     RETURNING *`,
    [submission_id, Number(grade), comment]
  );

  return sendSuccess(res, {
    statusCode: 201,
    message: 'Nilai berhasil disimpan.',
    data: rows[0],
  });
});

const updateGrade = asyncHandler(async (req, res) => {
  const { gradeId } = req.params;
  const { grade, comment } = req.body;

  const { rows } = await db.query(
    `UPDATE grades
     SET grade = COALESCE($1, grade),
         comment = COALESCE($2, comment),
         graded_at = CURRENT_TIMESTAMP
     WHERE grade_id = $3
     RETURNING *`,
    [grade !== undefined ? Number(grade) : null, comment !== undefined ? comment : null, gradeId]
  );

  if (rows.length === 0) {
    throw new AppError('Data nilai tidak ditemukan.', 404);
  }

  return sendSuccess(res, {
    message: 'Nilai berhasil diperbarui.',
    data: rows[0],
  });
});

const deleteGrade = asyncHandler(async (req, res) => {
  const { gradeId } = req.params;

  const { rows } = await db.query('DELETE FROM grades WHERE grade_id = $1 RETURNING *', [gradeId]);

  if (rows.length === 0) {
    throw new AppError('Data nilai tidak ditemukan.', 404);
  }

  return sendSuccess(res, {
    message: 'Data nilai berhasil dihapus.',
    data: rows[0],
  });
});

module.exports = {
  getGrades,
  getGradeById,
  createGrade,
  updateGrade,
  deleteGrade,
};
