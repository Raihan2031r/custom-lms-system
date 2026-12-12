const db = require('../config/db');
const { Comment } = require('../models');

const findAll = async ({ postId }) => {
  const params = [];
  let whereClause = '';

  if (postId) {
    params.push(postId);
    whereClause = 'WHERE cm.post_id = $1';
  }

  const { rows } = await db.query(
    `SELECT cm.*, u.full_name, u.username, u.role, u.picture_url
     FROM comments cm
     LEFT JOIN users u ON u.account_id = cm.account_id
     ${whereClause}
     ORDER BY cm.created_at ASC`,
    params
  );
  return Comment.fromRows(rows);
};

const findById = async (commentId) => {
  const { rows } = await db.query('SELECT * FROM comments WHERE comment_id = $1', [commentId]);
  return Comment.fromRow(rows[0]);
};

const create = async ({ post_id, account_id, content }) => {
  const { rows } = await db.query(
    `INSERT INTO comments (post_id, account_id, content)
     VALUES ($1, $2, $3)
     RETURNING *`,
    [post_id, account_id, content]
  );
  return Comment.fromRow(rows[0]);
};

const update = async (commentId, { content }) => {
  const { rows } = await db.query(
    `UPDATE comments
     SET content = $1,
         updated_at = CURRENT_TIMESTAMP
     WHERE comment_id = $2
     RETURNING *`,
    [content, commentId]
  );
  return Comment.fromRow(rows[0]);
};

const remove = async (commentId) => {
  const { rows } = await db.query('DELETE FROM comments WHERE comment_id = $1 RETURNING *', [
    commentId,
  ]);
  return Comment.fromRow(rows[0]);
};

module.exports = {
  findAll,
  findById,
  create,
  update,
  remove,
};
