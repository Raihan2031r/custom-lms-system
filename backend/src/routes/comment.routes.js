const express = require('express');
const commentController = require('../controllers/comment.controller');
const { authenticate } = require('../middlewares/authMiddleware');
const { validateBody, validateUUIDParams } = require('../middlewares/validateMiddleware');

const router = express.Router();

router.use(authenticate);

router.get('/', commentController.getComments);

router.post(
  '/',
  validateBody({
    post_id: { required: true, type: 'uuid' },
    content: { required: true, type: 'string', minLength: 1 },
  }),
  commentController.createComment
);

router.put(
  '/:commentId',
  validateUUIDParams('commentId'),
  validateBody({
    content: { required: true, type: 'string', minLength: 1 },
  }),
  commentController.updateComment
);

router.delete('/:commentId', validateUUIDParams('commentId'), commentController.deleteComment);

module.exports = router;
