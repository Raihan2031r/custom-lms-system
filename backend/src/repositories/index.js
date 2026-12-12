const userRepository = require('./user.repositories');
const courseRepository = require('./course.repositories');
const enrollmentRepository = require('./enrollment.repositories');
const sectionRepository = require('./section.repositories');
const postRepository = require('./post.repositories');
const commentRepository = require('./comment.repositories');
const submissionRepository = require('./submission.repositories');
const gradeRepository = require('./grade.repositories');
const groupRepository = require('./group.repositories');

module.exports = {
  userRepository,
  courseRepository,
  enrollmentRepository,
  sectionRepository,
  postRepository,
  commentRepository,
  submissionRepository,
  gradeRepository,
  groupRepository,
};
