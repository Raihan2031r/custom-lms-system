const db = require('../config/db');
const { Post, Comment } = require('../models');

const findAll = async ({ sectionId, courseId, postType, search, limit, offset }) => {
  const conditions = [];
  const params = [];

  if (sectionId) {
    params.push(sectionId);
    conditions.push(`p.section_id = $${params.length}`);
  }
  if (courseId) {
    params.push(courseId);
    conditions.push(`cs.course_id = $${params.length}`);
  }
  if (postType) {
    params.push(postType);
    conditions.push(`p.post_type = $${params.length}`);
  }
  if (search) {
    params.push(`%${search.trim()}%`);
    const idx = params.length;
    conditions.push(`(p.title ILIKE $${idx} OR p.content ILIKE $${idx})`);
  }

  const whereClause = conditions.length > 0 ? `WHERE ${conditions.join(' AND ')}` : '';

  const countResult = await db.query(
    `SELECT COUNT(*)::int AS total
     FROM posts p
     JOIN course_sections cs ON cs.section_id = p.section_id
     ${whereClause}`,
    params
  );

  const dataParams = [...params, limit, offset];
  const { rows } = await db.query(
    `SELECT p.*,
            cs.section_name, cs.course_id,
            c.course_name, c.course_code,
            u.full_name AS author_name, u.username AS author_username, u.role AS author_role, u.picture_url AS author_picture,
            (SELECT COUNT(*)::int FROM comments cm WHERE cm.post_id = p.post_id) AS comment_count,
            (SELECT COUNT(*)::int FROM submissions sb WHERE sb.post_id = p.post_id) AS submission_count
     FROM posts p
     JOIN course_sections cs ON cs.section_id = p.section_id
     JOIN courses c ON c.course_id = cs.course_id
     LEFT JOIN users u ON u.account_id = p.account_id
     ${whereClause}
     ORDER BY p.created_at DESC
     LIMIT $${dataParams.length - 1} OFFSET $${dataParams.length}`,
    dataParams
  );

  return {
    rows: Post.fromRows(rows),
    total: countResult.rows[0].total,
  };
};

const findById = async (postId) => {
  const { rows } = await db.query('SELECT * FROM posts WHERE post_id = $1', [postId]);
  return Post.fromRow(rows[0]);
};

const findByIdWithComments = async (postId) => {
  const postResult = await db.query(
    `SELECT p.*,
            cs.section_name, cs.course_id,
            c.course_name, c.course_code,
            u.full_name AS author_name, u.username AS author_username, u.role AS author_role, u.picture_url AS author_picture
     FROM posts p
     JOIN course_sections cs ON cs.section_id = p.section_id
     JOIN courses c ON c.course_id = cs.course_id
     LEFT JOIN users u ON u.account_id = p.account_id
     WHERE p.post_id = $1`,
    [postId]
  );

  if (postResult.rows.length === 0) return null;

  const commentsResult = await db.query(
    `SELECT cm.*, u.full_name, u.username, u.role, u.picture_url
     FROM comments cm
     LEFT JOIN users u ON u.account_id = cm.account_id
     WHERE cm.post_id = $1
     ORDER BY cm.created_at ASC`,
    [postId]
  );

  return Post.fromRow({
    ...postResult.rows[0],
    comments: Comment.fromRows(commentsResult.rows),
  });
};

const create = async ({ account_id, section_id, title, content, post_type, attachment_link = null }) => {
  const { rows } = await db.query(
    `INSERT INTO posts (account_id, section_id, title, content, post_type, attachment_link)
     VALUES ($1, $2, $3, $4, $5, $6)
     RETURNING *`,
    [account_id, section_id, title, content, post_type, attachment_link]
  );
  return Post.fromRow(rows[0]);
};

const update = async (postId, { title, content, post_type, attachment_link }) => {
  const { rows } = await db.query(
    `UPDATE posts
     SET title = COALESCE($1, title),
         content = COALESCE($2, content),
         post_type = COALESCE($3, post_type),
         attachment_link = COALESCE($4, attachment_link),
         updated_at = CURRENT_TIMESTAMP
     WHERE post_id = $5
     RETURNING *`,
    [title ?? null, content ?? null, post_type ?? null, attachment_link ?? null, postId]
  );
  return Post.fromRow(rows[0]);
};

const remove = async (postId) => {
  const { rows } = await db.query('DELETE FROM posts WHERE post_id = $1 RETURNING *', [postId]);
  return Post.fromRow(rows[0]);
};

module.exports = {
  findAll,
  findById,
  findByIdWithComments,
  create,
  update,
  remove,
};
