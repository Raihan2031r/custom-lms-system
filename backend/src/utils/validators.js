const UUID_REGEX = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

const USER_ROLES = ['admin', 'teacher', 'student'];
const POST_TYPES = ['announcement', 'assignment', 'discussion', 'material'];

const isUUID = (value) => typeof value === 'string' && UUID_REGEX.test(value);
const isEmail = (value) => typeof value === 'string' && EMAIL_REGEX.test(value);

const parsePagination = (query = {}) => {
  const page = Math.max(1, parseInt(query.page || '1', 10) || 1);
  const limit = Math.min(100, Math.max(1, parseInt(query.limit || '20', 10) || 20));
  const offset = (page - 1) * limit;
  return { page, limit, offset };
};

module.exports = {
  UUID_REGEX,
  EMAIL_REGEX,
  USER_ROLES,
  POST_TYPES,
  isUUID,
  isEmail,
  parsePagination,
};
