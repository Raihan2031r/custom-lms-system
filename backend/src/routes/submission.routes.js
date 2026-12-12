const express = require('express');
const submissionController = require('../controllers/submission.controller');
const { authenticate } = require('../middlewares/authMiddleware');
const { validateBody, validateUUIDParams } = require('../middlewares/validateMiddleware');

const router = express.Router();

router.use(authenticate);

router.get('/', submissionController.getSubmissions);
router.get(
  '/:submissionId',
  validateUUIDParams('submissionId'),
  submissionController.getSubmissionById
);

router.post(
  '/',
  validateBody({
    post_id: { required: true, type: 'uuid' },
    file_link: { required: true, type: 'string', minLength: 1 },
  }),
  submissionController.createSubmission
);

router.put(
  '/:submissionId',
  validateUUIDParams('submissionId'),
  validateBody({
    file_link: { required: true, type: 'string', minLength: 1 },
  }),
  submissionController.updateSubmission
);

router.delete(
  '/:submissionId',
  validateUUIDParams('submissionId'),
  submissionController.deleteSubmission
);

module.exports = router;
