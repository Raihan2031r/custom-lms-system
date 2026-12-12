const db = require('../config/db');
const { Submission } = require('../models');

const findAll = async ({ postId, courseId, accountId }) => {
  const conditions = [];
  const params = [];

  if (postId) {
    params.push(postId);
    conditions.push(`s.post_id = $${params.length}`);
  }
  if (courseId) {
    params.push(courseId);
    conditions.push(`cs.course_id = $${params.length}`);
  }
  if (accountId) {
    params.push(accountId);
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

  return Submission.fromRows(rows);
};

const findById = async (submissionId) => {
  const { rows } = await db.query('SELECT * FROM submissions WHERE submission_id = $1', [
    submissionId,
  ]);
  return Submission.fromRow(rows[0]);
};

const findByIdWithDetails = async (submissionId) => {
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
  return Submission.fromRow(rows[0]);
};

const existsById = async (submissionId) => {
  const { rows } = await db.query(
    'SELECT submission_id FROM submissions WHERE submission_id = $1',
    [submissionId]
  );
  return rows.length > 0;
};

const create = async ({ post_id, account_id, file_link }) => {
  const { rows } = await db.query(
    `INSERT INTO submissions (post_id, account_id, file_link)
     VALUES ($1, $2, $3)
     RETURNING *`,
    [post_id, account_id, file_link]
  );
  return Submission.fromRow(rows[0]);
};

const update = async (submissionId, { file_link }) => {
  const { rows } = await db.query(
    `UPDATE submissions
     SET file_link = $1,
         submitted_at = CURRENT_TIMESTAMP
     WHERE submission_id = $2
     RETURNING *`,
    [file_link, submissionId]
  );
  return Submission.fromRow(rows[0]);
};

const remove = async (submissionId) => {
  const { rows } = await db.query(
    'DELETE FROM submissions WHERE submission_id = $1 RETURNING *',
    [submissionId]
  );
  return Submission.fromRow(rows[0]);
};

module.exports = {
  findAll,
  findById,
  findByIdWithDetails,
  existsById,
  create,
  update,
  remove,
};
