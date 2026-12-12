const express = require('express');
const groupController = require('../controllers/group.controller');
const { authenticate, authorize } = require('../middlewares/authMiddleware');
const { validateBody, validateUUIDParams } = require('../middlewares/validateMiddleware');

const router = express.Router();

router.use(authenticate);

router.get('/', groupController.getGroups);
router.get('/:groupId', validateUUIDParams('groupId'), groupController.getGroupById);

router.post(
  '/',
  authorize('admin', 'teacher'),
  validateBody({
    course_id: { required: true, type: 'uuid' },
    group_name: { required: true, type: 'string', minLength: 2, maxLength: 255 },
  }),
  groupController.createGroup
);

router.put(
  '/:groupId',
  authorize('admin', 'teacher'),
  validateUUIDParams('groupId'),
  validateBody({
    group_name: { required: true, type: 'string', minLength: 2, maxLength: 255 },
  }),
  groupController.updateGroup
);

router.delete(
  '/:groupId',
  authorize('admin', 'teacher'),
  validateUUIDParams('groupId'),
  groupController.deleteGroup
);

// Group members routes
router.get(
  '/:groupId/members',
  validateUUIDParams('groupId'),
  groupController.getGroupMembers
);

router.post(
  '/:groupId/members',
  validateUUIDParams('groupId'),
  validateBody({
    account_id: { required: false, type: 'uuid' },
  }),
  groupController.addGroupMember
);

router.delete(
  '/:groupId/members/:accountId',
  validateUUIDParams('groupId', 'accountId'),
  groupController.removeGroupMember
);

module.exports = router;
