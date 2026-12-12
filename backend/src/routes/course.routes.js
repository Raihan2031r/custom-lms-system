const express = require('express');
const courseController = require('../controllers/course.controller');
const enrollmentController = require('../controllers/enrollment.controller');
const sectionController = require('../controllers/section.controller');
const { authenticate, authorize } = require('../middlewares/authMiddleware');
const { validateBody, validateUUIDParams } = require('../middlewares/validateMiddleware');

const router = express.Router();

router.use(authenticate);

router.get('/', courseController.getAllCourses);
router.get('/my', courseController.getMyCourses);
router.get('/:courseId', validateUUIDParams('courseId'), courseController.getCourseById);

router.post(
  '/',
  authorize('admin', 'teacher'),
  validateBody({
    course_name: { required: true, type: 'string', minLength: 2, maxLength: 255 },
    course_code: { required: true, type: 'string', minLength: 2, maxLength: 50 },
    description: { required: false, type: 'string' },
  }),
  courseController.createCourse
);

router.put(
  '/:courseId',
  authorize('admin', 'teacher'),
  validateUUIDParams('courseId'),
  validateBody({
    course_name: { required: false, type: 'string', minLength: 2, maxLength: 255 },
    course_code: { required: false, type: 'string', minLength: 2, maxLength: 50 },
    description: { required: false, type: 'string' },
  }),
  courseController.updateCourse
);

router.delete(
  '/:courseId',
  authorize('admin', 'teacher'),
  validateUUIDParams('courseId'),
  courseController.deleteCourse
);

// Nested routes pada Course untuk kemudahan akses RESTful
router.get(
  '/:courseId/enrollments',
  validateUUIDParams('courseId'),
  enrollmentController.getEnrollments
);
router.post(
  '/:courseId/enrollments',
  validateUUIDParams('courseId'),
  enrollmentController.enrollUser
);

router.get(
  '/:courseId/sections',
  validateUUIDParams('courseId'),
  sectionController.getSections
);
router.post(
  '/:courseId/sections',
  authorize('admin', 'teacher'),
  validateUUIDParams('courseId'),
  validateBody({
    section_name: { required: true, type: 'string', minLength: 2, maxLength: 255 },
  }),
  sectionController.createSection
);

module.exports = router;
