const express = require('express');
const authController = require('../controllers/auth.controller');
const { authenticate } = require('../middlewares/authMiddleware');
const { validateBody } = require('../middlewares/validateMiddleware');
const { createRateLimiter } = require('../middlewares/rateLimiter');
const { USER_ROLES } = require('../utils/validators');

const router = express.Router();

const authLimiter = createRateLimiter({
  windowMs: 15 * 60 * 1000,
  maxRequests: 30,
  message: 'Terlalu banyak percobaan autentikasi. Silakan coba lagi beberapa saat lagi.',
});

router.post(
  '/register',
  authLimiter,
  validateBody({
    username: { required: true, type: 'string', minLength: 3, maxLength: 255 },
    email: { required: true, type: 'email' },
    full_name: { required: true, type: 'string', minLength: 2, maxLength: 255 },
    id: { required: true, type: 'string', minLength: 2, maxLength: 255 },
    password: { required: true, type: 'string', minLength: 6, maxLength: 255 },
    role: { required: false, type: 'string', enum: USER_ROLES },
  }),
  authController.register
);

router.post(
  '/login',
  authLimiter,
  validateBody({
    password: { required: true, type: 'string' },
  }),
  authController.login
);

router.get('/me', authenticate, authController.getMe);

router.put(
  '/profile',
  authenticate,
  validateBody({
    username: { required: false, type: 'string', minLength: 3, maxLength: 255 },
    email: { required: false, type: 'email' },
    full_name: { required: false, type: 'string', minLength: 2, maxLength: 255 },
  }),
  authController.updateProfile
);

router.put(
  '/change-password',
  authenticate,
  validateBody({
    current_password: { required: true, type: 'string' },
    new_password: { required: true, type: 'string', minLength: 6, maxLength: 255 },
  }),
  authController.changePassword
);

module.exports = router;
