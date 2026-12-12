const AppError = require('../utils/AppError');
const { isUUID, isEmail } = require('../utils/validators');

const validateUUIDParams = (...paramNames) => (req, res, next) => {
  const errors = [];

  for (const name of paramNames) {
    const value = req.params[name];
    if (value !== undefined && !isUUID(value)) {
      errors.push({
        field: name,
        message: `Parameter '${name}' harus berformat UUID yang valid.`,
      });
    }
  }

  if (errors.length > 0) {
    return next(new AppError('Parameter URL tidak valid.', 400, errors));
  }

  return next();
};

const validateBody = (schema) => (req, res, next) => {
  const body = req.body || {};
  const errors = [];

  for (const [field, rules] of Object.entries(schema)) {
    const value = body[field];

    if (value === undefined || value === null || value === '') {
      if (rules.required) {
        errors.push({
          field,
          message: rules.requiredMessage || `Field '${field}' wajib diisi.`,
        });
      }
      continue;
    }

    if (rules.type === 'string') {
      if (typeof value !== 'string') {
        errors.push({ field, message: `Field '${field}' harus berupa teks (string).` });
        continue;
      }
      const trimmed = value.trim();
      if (rules.required && trimmed.length === 0) {
        errors.push({ field, message: `Field '${field}' tidak boleh hanya berisi spasi.` });
        continue;
      }
      if (rules.minLength && trimmed.length < rules.minLength) {
        errors.push({
          field,
          message: `Field '${field}' minimal ${rules.minLength} karakter.`,
        });
      }
      if (rules.maxLength && trimmed.length > rules.maxLength) {
        errors.push({
          field,
          message: `Field '${field}' maksimal ${rules.maxLength} karakter.`,
        });
      }
    } else if (rules.type === 'email') {
      if (typeof value !== 'string' || !isEmail(value.trim())) {
        errors.push({ field, message: `Field '${field}' harus berupa alamat email yang valid.` });
      }
    } else if (rules.type === 'uuid') {
      if (!isUUID(value)) {
        errors.push({ field, message: `Field '${field}' harus berformat UUID yang valid.` });
      }
    } else if (rules.type === 'number') {
      const numValue = typeof value === 'number' ? value : Number(value);
      if (Number.isNaN(numValue)) {
        errors.push({ field, message: `Field '${field}' harus berupa angka.` });
        continue;
      }
      if (rules.min !== undefined && numValue < rules.min) {
        errors.push({ field, message: `Field '${field}' minimal bernilai ${rules.min}.` });
      }
      if (rules.max !== undefined && numValue > rules.max) {
        errors.push({ field, message: `Field '${field}' maksimal bernilai ${rules.max}.` });
      }
    }

    if (rules.enum && !rules.enum.includes(value)) {
      errors.push({
        field,
        message: `Field '${field}' harus salah satu dari: ${rules.enum.join(', ')}.`,
      });
    }
  }

  if (errors.length > 0) {
    return next(new AppError('Validasi input gagal.', 400, errors));
  }

  return next();
};

module.exports = {
  validateUUIDParams,
  validateBody,
};
