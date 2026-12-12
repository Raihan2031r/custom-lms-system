const User = require('./user.model');
const Course = require('./course.model');
const Enrollment = require('./enrollment.model');
const CourseSection = require('./section.model');
const Post = require('./post.model');
const Comment = require('./comment.model');
const Submission = require('./submission.model');
const Grade = require('./grade.model');
const { Group, GroupMember } = require('./group.model');

module.exports = {
  User,
  Course,
  Enrollment,
  CourseSection,
  Post,
  Comment,
  Submission,
  Grade,
  Group,
  GroupMember,
};
