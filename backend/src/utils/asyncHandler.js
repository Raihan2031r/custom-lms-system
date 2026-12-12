/**
 * Wrapper untuk async route handlers & middlewares agar setiap error
 * diteruskan secara konsisten ke errorHandler middleware.
 */
const asyncHandler = (fn) => (req, res, next) => {
  Promise.resolve(fn(req, res, next)).catch(next);
};

module.exports = asyncHandler;
