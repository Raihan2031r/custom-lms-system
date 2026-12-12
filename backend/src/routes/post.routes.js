const express = require('express');
const postController = require('../controllers/post.controller');
const commentController = require('../controllers/comment.controller');
const submissionController = require('../controllers/submission.controller');
const { authenticate } = require('../middlewares/authMiddleware');
const { validateBody, validateUUIDParams } = require('../middlewares/validateMiddleware');
const { POST_TYPES } = require('../utils/validators');

const router = express.Router();

router.use(authenticate);

router.get('/', postController.getPosts);
router.get('/:postId', validateUUIDParams('postId'), postController.getPostById);

router.post(
  '/',
  validateBody({
    section_id: { required: true, type: 'uuid' },
    title: { required: true, type: 'string', minLength: 2, maxLength: 255 },
    content: { required: true, type: 'string', minLength: 1 },
    post_type: { required: true, type: 'string', enum: POST_TYPES },
    attachment_link: { required: false, type: 'string' },
  }),
  postController.createPost
);

router.put(
  '/:postId',
  validateUUIDParams('postId'),
  validateBody({
    title: { required: false, type: 'string', minLength: 2, maxLength: 255 },
    content: { required: false, type: 'string', minLength: 1 },
    post_type: { required: false, type: 'string', enum: POST_TYPES },
    attachment_link: { required: false, type: 'string' },
  }),
  postController.updatePost
);

router.delete('/:postId', validateUUIDParams('postId'), postController.deletePost);

// Nested routes untuk komentar & pengumpulan tugas pada post
router.get('/:postId/comments', validateUUIDParams('postId'), commentController.getComments);
router.post(
  '/:postId/comments',
  validateUUIDParams('postId'),
  validateBody({
    content: { required: true, type: 'string', minLength: 1 },
  }),
  commentController.createComment
);

router.get(
  '/:postId/submissions',
  validateUUIDParams('postId'),
  submissionController.getSubmissions
);
router.post(
  '/:postId/submissions',
  validateUUIDParams('postId'),
  validateBody({
    file_link: { required: true, type: 'string', minLength: 1 },
  }),
  submissionController.createSubmission
);

module.exports = router;
