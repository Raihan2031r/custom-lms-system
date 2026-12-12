const db = require('../config/db');
const { Enrollment } = require('../models');

const findAll = async ({ courseId, accountId, role }) => {
  const conditions = [];
  const params = [];

  if (courseId) {
    params.push(courseId);
    conditions.push(`e.course_id = $${params.length}`);
  }
  if (accountId) {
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

  return Enrollment.fromRows(rows);
};

const findById = async (enrollmentId) => {
  const { rows } = await db.query('SELECT * FROM enrollments WHERE enrollment_id = $1', [
    enrollmentId,
  ]);
  return Enrollment.fromRow(rows[0]);
};

const existsByAccountAndCourse = async (accountId, courseId) => {
  const { rows } = await db.query(
    'SELECT enrollment_id FROM enrollments WHERE account_id = $1 AND course_id = $2',
    [accountId, courseId]
  );
  return rows.length > 0;
};

const create = async ({ account_id, course_id }) => {
  const { rows } = await db.query(
    `INSERT INTO enrollments (account_id, course_id)
     VALUES ($1, $2)
     RETURNING *`,
    [account_id, course_id]
  );
  return Enrollment.fromRow(rows[0]);
};

const remove = async (enrollmentId) => {
  const { rows } = await db.query(
    'DELETE FROM enrollments WHERE enrollment_id = $1 RETURNING *',
    [enrollmentId]
  );
  return Enrollment.fromRow(rows[0]);
};

module.exports = {
  findAll,
  findById,
  existsByAccountAndCourse,
  create,
  remove,
};
