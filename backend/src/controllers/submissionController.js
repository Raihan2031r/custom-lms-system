const db = require('../config/db');
const AppError = require('../utils/AppError');
const asyncHandler = require('../utils/asyncHandler');
const { sendSuccess } = require('../utils/response');
const { isUUID } = require('../utils/validators');

const getSubmissions = asyncHandler(async (req, res) => {
  const postId = req.params.postId || req.query.post_id;
  const { account_id, course_id } = req.query;

  const conditions = [];
  const params = [];

  if (postId) {
    if (!isUUID(postId)) {
      throw new AppError('Format post_id harus berupa UUID yang valid.', 400);
    }
    params.push(postId);
    conditions.push(`s.post_id = $${params.length}`);
  }

  if (course_id) {
    if (!isUUID(course_id)) {
      throw new AppError('Format course_id harus berupa UUID yang valid.', 400);
    }
    params.push(course_id);
    conditions.push(`cs.course_id = $${params.length}`);
  }

  // Mahasiswa hanya boleh melihat submission miliknya sendiri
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
    `SELECT s.*,
            p.title AS post_title, p.section_id,
            cs.course_id, c.course_name, c.course_code,
            u.full_name AS student_name, u.username AS student_username, u.id AS student_identifier,
            g.grade_id, g.grade, g.comment AS grade_comment, g.graded_at
     FROM submissions s
     JOIN posts p ON p.post_id = s.post_id
     JOIN course_sections cs ON cs.section_id = p.section_id
     JOIN courses c ON c.course_id = cs.course_id
     JOIN users u ON u.account_id = s.account_id
     LEFT JOIN grades g ON g.submission_id = s.submission_id
     ${whereClause}
     ORDER BY s.submitted_at DESC`,
    params
  );

  return sendSuccess(res, {
    message: 'Daftar submission berhasil diambil.',
    data: rows,
  });
});

const getSubmissionById = asyncHandler(async (req, res) => {
  const { submissionId } = req.params;

  const { rows } = await db.query(
    `SELECT s.*,
            p.title AS post_title, p.section_id,
            u.full_name AS student_name, u.username AS student_username, u.id AS student_identifier,
            g.grade_id, g.grade, g.comment AS grade_comment, g.graded_at
     FROM submissions s
     JOIN posts p ON p.post_id = s.post_id
     JOIN users u ON u.account_id = s.account_id
     LEFT JOIN grades g ON g.submission_id = s.submission_id
     WHERE s.submission_id = $1`,
    [submissionId]
  );

  if (rows.length === 0) {
    throw new AppError('Submission tidak ditemukan.', 404);
  }

  const submission = rows[0];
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

  const postResult = await db.query('SELECT post_id, post_type FROM posts WHERE post_id = $1', [
    post_id,
  ]);
  if (postResult.rows.length === 0) {
    throw new AppError('Post tugas tidak ditemukan.', 404);
  }

  if (postResult.rows[0].post_type !== 'assignment') {
    throw new AppError(
      "Pengumpulan tugas (submission) hanya dapat dilakukan pada post dengan tipe 'assignment'.",
      400
    );
  }

  const { rows } = await db.query(
    `INSERT INTO submissions (post_id, account_id, file_link)
     VALUES ($1, $2, $3)
     RETURNING *`,
    [post_id, req.user.account_id, file_link.trim()]
  );

  return sendSuccess(res, {
    statusCode: 201,
    message: 'Tugas berhasil dikumpulkan.',
    data: rows[0],
  });
});

const updateSubmission = asyncHandler(async (req, res) => {
  const { submissionId } = req.params;
  const { file_link } = req.body;

  const existing = await db.query('SELECT * FROM submissions WHERE submission_id = $1', [
    submissionId,
  ]);
  if (existing.rows.length === 0) {
    throw new AppError('Submission tidak ditemukan.', 404);
  }

  const submission = existing.rows[0];
  if (submission.account_id !== req.user.account_id && req.user.role !== 'admin') {
    throw new AppError('Anda tidak memiliki izin untuk mengubah submission ini.', 403);
  }

  const { rows } = await db.query(
    `UPDATE submissions
     SET file_link = $1,
         submitted_at = CURRENT_TIMESTAMP
     WHERE submission_id = $2
     RETURNING *`,
    [file_link.trim(), submissionId]
  );

  return sendSuccess(res, {
    message: 'Submission berhasil diperbarui.',
    data: rows[0],
  });
});

const deleteSubmission = asyncHandler(async (req, res) => {
  const { submissionId } = req.params;

  const existing = await db.query('SELECT * FROM submissions WHERE submission_id = $1', [
    submissionId,
  ]);
  if (existing.rows.length === 0) {
    throw new AppError('Submission tidak ditemukan.', 404);
  }

  const submission = existing.rows[0];
  const isOwner = submission.account_id === req.user.account_id;
  const isStaff = req.user.role === 'admin' || req.user.role === 'teacher';

  if (!isOwner && !isStaff) {
    throw new AppError('Anda tidak memiliki izin untuk menghapus submission ini.', 403);
  }

  await db.query('DELETE FROM submissions WHERE submission_id = $1', [submissionId]);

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
