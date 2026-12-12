const db = require('../config/db');
const { User } = require('../models');

const PUBLIC_FIELDS = User.PUBLIC_COLUMNS.join(', ');

const findAll = async ({ role, major, faculty, search, limit, offset }) => {
  const conditions = [];
  const params = [];

  if (role) {
    params.push(role);
    conditions.push(`role = $${params.length}`);
  }
  if (major) {
    params.push(major);
    conditions.push(`LOWER(major) = LOWER($${params.length})`);
  }
  if (faculty) {
    params.push(faculty);
    conditions.push(`LOWER(faculty) = LOWER($${params.length})`);
  }
  if (search) {
    params.push(`%${search.trim()}%`);
    const idx = params.length;
    conditions.push(
      `(full_name ILIKE $${idx} OR username ILIKE $${idx} OR email ILIKE $${idx} OR id ILIKE $${idx})`
    );
  }

  const whereClause = conditions.length > 0 ? `WHERE ${conditions.join(' AND ')}` : '';

  const countResult = await db.query(
    `SELECT COUNT(*)::int AS total FROM users ${whereClause}`,
    params
  );

  const dataParams = [...params, limit, offset];
  const { rows } = await db.query(
    `SELECT ${PUBLIC_FIELDS}
     FROM users
     ${whereClause}
     ORDER BY created_at DESC
     LIMIT $${dataParams.length - 1} OFFSET $${dataParams.length}`,
    dataParams
  );

  return {
    rows: User.fromRows(rows),
    total: countResult.rows[0].total,
  };
};

const findById = async (accountId) => {
  const { rows } = await db.query(
    `SELECT ${PUBLIC_FIELDS} FROM users WHERE account_id = $1`,
    [accountId]
  );
  return User.fromRow(rows[0]);
};

const findByEmailOrUsernameWithPassword = async (identifier) => {
  const { rows } = await db.query(
    `SELECT * FROM users WHERE LOWER(email) = LOWER($1) OR username = $1 LIMIT 1`,
    [identifier]
  );
  return rows[0] || null;
};

const findPasswordById = async (accountId) => {
  const { rows } = await db.query('SELECT password FROM users WHERE account_id = $1', [accountId]);
  return rows[0]?.password || null;
};

const existsById = async (accountId) => {
  const { rows } = await db.query('SELECT account_id FROM users WHERE account_id = $1', [accountId]);
  return rows.length > 0;
};

const create = async ({
  username,
  email,
  full_name,
  id,
  picture_url = null,
  major = null,
  faculty = null,
  role = 'student',
  password,
}) => {
  const { rows } = await db.query(
    `INSERT INTO users (username, email, full_name, id, picture_url, major, faculty, role, password)
     VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9)
     RETURNING ${PUBLIC_FIELDS}`,
    [username, email, full_name, id, picture_url, major, faculty, role, password]
  );
  return User.fromRow(rows[0]);
};

const update = async (
  accountId,
  { username, email, full_name, id, picture_url, major, faculty, role, password }
) => {
  const { rows } = await db.query(
    `UPDATE users
     SET username = COALESCE($1, username),
         email = COALESCE($2, email),
         full_name = COALESCE($3, full_name),
         id = COALESCE($4, id),
         picture_url = COALESCE($5, picture_url),
         major = COALESCE($6, major),
         faculty = COALESCE($7, faculty),
         role = COALESCE($8, role),
         password = COALESCE($9, password),
         updated_at = CURRENT_TIMESTAMP
     WHERE account_id = $10
     RETURNING ${PUBLIC_FIELDS}`,
    [
      username ?? null,
      email ?? null,
      full_name ?? null,
      id ?? null,
      picture_url ?? null,
      major ?? null,
      faculty ?? null,
      role ?? null,
      password ?? null,
      accountId,
    ]
  );
  return User.fromRow(rows[0]);
};

const updatePassword = async (accountId, hashedPassword) => {
  await db.query(
    'UPDATE users SET password = $1, updated_at = CURRENT_TIMESTAMP WHERE account_id = $2',
    [hashedPassword, accountId]
  );
};

const remove = async (accountId) => {
  const { rows } = await db.query(
    'DELETE FROM users WHERE account_id = $1 RETURNING account_id, username, email',
    [accountId]
  );
  return rows[0] || null;
};

module.exports = {
  findAll,
  findById,
  findByEmailOrUsernameWithPassword,
  findPasswordById,
  existsById,
  create,
  update,
  updatePassword,
  remove,
};
