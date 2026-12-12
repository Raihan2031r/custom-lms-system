const express = require('express');
const enrollmentController = require('../controllers/enrollment.controller');
const { authenticate } = require('../middlewares/authMiddleware');
const { validateBody, validateUUIDParams } = require('../middlewares/validateMiddleware');

const router = express.Router();

router.use(authenticate);

router.get('/', enrollmentController.getEnrollments);

router.post(
  '/',
  validateBody({
    course_id: { required: true, type: 'uuid' },
    account_id: { required: false, type: 'uuid' },
  }),
  enrollmentController.enrollUser
);

router.delete(
  '/:enrollmentId',
  validateUUIDParams('enrollmentId'),
  enrollmentController.unenrollUser
);

module.exports = router;
