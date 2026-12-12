const express = require('express');
const gradeController = require('../controllers/grade.controller');
const { authenticate, authorize } = require('../middlewares/authMiddleware');
const { validateBody, validateUUIDParams } = require('../middlewares/validateMiddleware');

const router = express.Router();

router.use(authenticate);

router.get('/', gradeController.getGrades);
router.get('/:gradeId', validateUUIDParams('gradeId'), gradeController.getGradeById);

router.post(
  '/',
  authorize('admin', 'teacher'),
  validateBody({
    submission_id: { required: true, type: 'uuid' },
    grade: { required: true, type: 'number', min: 0, max: 999.99 },
    comment: { required: false, type: 'string' },
  }),
  gradeController.createGrade
);

router.put(
  '/:gradeId',
  authorize('admin', 'teacher'),
  validateUUIDParams('gradeId'),
  validateBody({
    grade: { required: false, type: 'number', min: 0, max: 999.99 },
    comment: { required: false, type: 'string' },
  }),
  gradeController.updateGrade
);

router.delete(
  '/:gradeId',
  authorize('admin', 'teacher'),
  validateUUIDParams('gradeId'),
  gradeController.deleteGrade
);

module.exports = router;
