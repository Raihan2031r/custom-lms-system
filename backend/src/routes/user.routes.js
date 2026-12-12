const express = require('express');
const userController = require('../controllers/user.controller');
const { authenticate, authorize } = require('../middlewares/authMiddleware');
const { validateBody, validateUUIDParams } = require('../middlewares/validateMiddleware');
const { USER_ROLES } = require('../utils/validators');

const router = express.Router();

router.use(authenticate);

router.get('/', userController.getAllUsers);
router.get('/:accountId', validateUUIDParams('accountId'), userController.getUserById);

router.post(
  '/',
  authorize('admin'),
  validateBody({
    username: { required: true, type: 'string', minLength: 3, maxLength: 255 },
    email: { required: true, type: 'email' },
    full_name: { required: true, type: 'string', minLength: 2, maxLength: 255 },
    id: { required: true, type: 'string', minLength: 2, maxLength: 255 },
    password: { required: true, type: 'string', minLength: 6, maxLength: 255 },
    role: { required: false, type: 'string', enum: USER_ROLES },
  }),
  userController.createUser
);

router.put(
  '/:accountId',
  validateUUIDParams('accountId'),
  validateBody({
    username: { required: false, type: 'string', minLength: 3, maxLength: 255 },
    email: { required: false, type: 'email' },
    full_name: { required: false, type: 'string', minLength: 2, maxLength: 255 },
    id: { required: false, type: 'string', minLength: 2, maxLength: 255 },
    role: { required: false, type: 'string', enum: USER_ROLES },
  }),
  userController.updateUser
);

router.delete(
  '/:accountId',
  authorize('admin'),
  validateUUIDParams('accountId'),
  userController.deleteUser
);

module.exports = router;
