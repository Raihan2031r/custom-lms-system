const db = require('../config/db');
const { Course, CourseSection, Group } = require('../models');

const findAll = async ({ search, limit, offset }) => {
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

  return {
    rows: Course.fromRows(rows),
    total: countResult.rows[0].total,
  };
};

const findByEnrolledUser = async (accountId) => {
  const { rows } = await db.query(
    `SELECT c.*, e.enrollment_id, e.enrolled_at,
            (SELECT COUNT(*)::int FROM course_sections cs WHERE cs.course_id = c.course_id) AS section_count
     FROM enrollments e
     JOIN courses c ON c.course_id = e.course_id
     WHERE e.account_id = $1
     ORDER BY e.enrolled_at DESC`,
    [accountId]
  );
  return Course.fromRows(rows);
};

const findByIdWithDetails = async (courseId) => {
  const courseResult = await db.query('SELECT * FROM courses WHERE course_id = $1', [courseId]);
  if (courseResult.rows.length === 0) return null;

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

  return Course.fromRow({
    ...courseResult.rows[0],
    enrollment_count: enrollmentCountResult.rows[0].total,
    sections: CourseSection.fromRows(sectionsResult.rows),
    groups: Group.fromRows(groupsResult.rows),
  });
};

const existsById = async (courseId) => {
  const { rows } = await db.query('SELECT course_id FROM courses WHERE course_id = $1', [courseId]);
  return rows.length > 0;
};

const create = async ({ course_name, course_code, description = null, autoEnrollAccountId = null }) => {
  const client = await db.getClient();
  try {
    await client.query('BEGIN');

    const { rows } = await client.query(
      `INSERT INTO courses (course_name, course_code, description)
       VALUES ($1, $2, $3)
       RETURNING *`,
      [course_name, course_code, description]
    );

    const course = Course.fromRow(rows[0]);

    if (autoEnrollAccountId) {
      await client.query('INSERT INTO enrollments (account_id, course_id) VALUES ($1, $2)', [
        autoEnrollAccountId,
        course.course_id,
      ]);
    }

    await client.query('COMMIT');
    return course;
  } catch (err) {
    await client.query('ROLLBACK');
    throw err;
  } finally {
    client.release();
  }
};

const update = async (courseId, { course_name, course_code, description }) => {
  const { rows } = await db.query(
    `UPDATE courses
     SET course_name = COALESCE($1, course_name),
         course_code = COALESCE($2, course_code),
         description = COALESCE($3, description),
         updated_at = CURRENT_TIMESTAMP
     WHERE course_id = $4
     RETURNING *`,
    [course_name ?? null, course_code ?? null, description ?? null, courseId]
  );
  return Course.fromRow(rows[0]);
};

const remove = async (courseId) => {
  const { rows } = await db.query('DELETE FROM courses WHERE course_id = $1 RETURNING *', [
    courseId,
  ]);
  return Course.fromRow(rows[0]);
};

module.exports = {
  findAll,
  findByEnrolledUser,
  findByIdWithDetails,
  existsById,
  create,
  update,
  remove,
};
