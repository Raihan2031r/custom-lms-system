const AppError = require('../utils/AppError');

const notFound = (req, res, next) => {
  next(new AppError(`Endpoint ${req.method} ${req.originalUrl} tidak ditemukan.`, 404));
};

module.exports = notFound;
