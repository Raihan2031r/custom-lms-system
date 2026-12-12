const db = require('../config/db');
const { CourseSection, Post } = require('../models');

const findAll = async ({ courseId }) => {
  const params = [];
  let whereClause = '';

  if (courseId) {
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
  return CourseSection.fromRows(rows);
};

const findByIdWithPosts = async (sectionId) => {
  const sectionResult = await db.query(
    `SELECT cs.*, c.course_name, c.course_code
     FROM course_sections cs
     JOIN courses c ON c.course_id = cs.course_id
     WHERE cs.section_id = $1`,
    [sectionId]
  );

  if (sectionResult.rows.length === 0) return null;

  const postsResult = await db.query(
    `SELECT p.*, u.full_name AS author_name, u.username AS author_username, u.role AS author_role, u.picture_url AS author_picture,
            (SELECT COUNT(*)::int FROM comments cm WHERE cm.post_id = p.post_id) AS comment_count
     FROM posts p
     LEFT JOIN users u ON u.account_id = p.account_id
     WHERE p.section_id = $1
     ORDER BY p.created_at DESC`,
    [sectionId]
  );

  return CourseSection.fromRow({
    ...sectionResult.rows[0],
    posts: Post.fromRows(postsResult.rows),
  });
};

const existsById = async (sectionId) => {
  const { rows } = await db.query('SELECT section_id FROM course_sections WHERE section_id = $1', [
    sectionId,
  ]);
  return rows.length > 0;
};

const create = async ({ course_id, section_name }) => {
  const { rows } = await db.query(
    `INSERT INTO course_sections (course_id, section_name)
     VALUES ($1, $2)
     RETURNING *`,
    [course_id, section_name]
  );
  return CourseSection.fromRow(rows[0]);
};

const update = async (sectionId, { section_name }) => {
  const { rows } = await db.query(
    `UPDATE course_sections
     SET section_name = COALESCE($1, section_name),
         updated_at = CURRENT_TIMESTAMP
     WHERE section_id = $2
     RETURNING *`,
    [section_name ?? null, sectionId]
  );
  return CourseSection.fromRow(rows[0]);
};

const remove = async (sectionId) => {
  const { rows } = await db.query(
    'DELETE FROM course_sections WHERE section_id = $1 RETURNING *',
    [sectionId]
  );
  return CourseSection.fromRow(rows[0]);
};

module.exports = {
  findAll,
  findByIdWithPosts,
  existsById,
  create,
  update,
  remove,
};
