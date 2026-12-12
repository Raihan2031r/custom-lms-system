const db = require('../config/db');
const { Grade } = require('../models');

const findAll = async ({ submissionId, postId, courseId, accountId }) => {
  const conditions = [];
  const params = [];

  if (submissionId) {
    params.push(submissionId);
    conditions.push(`g.submission_id = $${params.length}`);
  }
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

  return Grade.fromRows(rows);
};

const findByIdWithDetails = async (gradeId) => {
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
  return Grade.fromRow(rows[0]);
};

const findBySubmissionId = async (submissionId) => {
  const { rows } = await db.query('SELECT * FROM grades WHERE submission_id = $1', [submissionId]);
  return Grade.fromRow(rows[0]);
};

const create = async ({ submission_id, grade, comment = null }) => {
  const { rows } = await db.query(
    `INSERT INTO grades (submission_id, grade, comment)
     VALUES ($1, $2, $3)
     RETURNING *`,
    [submission_id, grade, comment]
  );
  return Grade.fromRow(rows[0]);
};

const update = async (gradeId, { grade, comment }) => {
  const { rows } = await db.query(
    `UPDATE grades
     SET grade = COALESCE($1, grade),
         comment = COALESCE($2, comment),
         graded_at = CURRENT_TIMESTAMP
     WHERE grade_id = $3
     RETURNING *`,
    [grade ?? null, comment ?? null, gradeId]
  );
  return Grade.fromRow(rows[0]);
};

const remove = async (gradeId) => {
  const { rows } = await db.query('DELETE FROM grades WHERE grade_id = $1 RETURNING *', [gradeId]);
  return Grade.fromRow(rows[0]);
};

module.exports = {
  findAll,
  findByIdWithDetails,
  findBySubmissionId,
  create,
  update,
  remove,
};
