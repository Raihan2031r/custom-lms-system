const express = require('express');
const sectionController = require('../controllers/section.controller');
const { authenticate, authorize } = require('../middlewares/authMiddleware');
const { validateBody, validateUUIDParams } = require('../middlewares/validateMiddleware');

const router = express.Router();

router.use(authenticate);

router.get('/', sectionController.getSections);
router.get('/:sectionId', validateUUIDParams('sectionId'), sectionController.getSectionById);

router.post(
  '/',
  authorize('admin', 'teacher'),
  validateBody({
    course_id: { required: true, type: 'uuid' },
    section_name: { required: true, type: 'string', minLength: 2, maxLength: 255 },
  }),
  sectionController.createSection
);

router.put(
  '/:sectionId',
  authorize('admin', 'teacher'),
  validateUUIDParams('sectionId'),
  validateBody({
    section_name: { required: true, type: 'string', minLength: 2, maxLength: 255 },
  }),
  sectionController.updateSection
);

router.delete(
  '/:sectionId',
  authorize('admin', 'teacher'),
  validateUUIDParams('sectionId'),
  sectionController.deleteSection
);

module.exports = router;
