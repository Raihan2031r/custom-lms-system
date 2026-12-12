const express = require('express');
const db = require('../config/db');
const { sendSuccess } = require('../utils/response');

const authRoutes = require('./auth.routes');
const userRoutes = require('./user.routes');
const courseRoutes = require('./course.routes');
const enrollmentRoutes = require('./enrollment.routes');
const sectionRoutes = require('./section.routes');
const postRoutes = require('./post.routes');
const commentRoutes = require('./comment.routes');
const submissionRoutes = require('./submission.routes');
const gradeRoutes = require('./grade.routes');
const groupRoutes = require('./group.routes');

const router = express.Router();

router.get('/health', async (req, res) => {
  try {
    const dbStatus = await db.testConnection();
    return sendSuccess(res, {
      message: 'LMS Backend API berjalan normal.',
      data: {
        status: 'ok',
        uptime: process.uptime(),
        database: {
          connected: true,
          name: dbStatus.db_name,
          serverTime: dbStatus.current_time,
        },
      },
    });
  } catch (err) {
    return res.status(503).json({
      success: false,
      status: 'error',
      message: 'Server berjalan namun koneksi ke database PostgreSQL gagal.',
      data: {
        status: 'degraded',
        uptime: process.uptime(),
        database: {
          connected: false,
          error: err.message || err.code || 'Tidak dapat terhubung ke PostgreSQL',
        },
      },
    });
  }
});

router.use('/auth', authRoutes);
router.use('/users', userRoutes);
router.use('/courses', courseRoutes);
router.use('/enrollments', enrollmentRoutes);
router.use('/sections', sectionRoutes);
router.use('/posts', postRoutes);
router.use('/comments', commentRoutes);
router.use('/submissions', submissionRoutes);
router.use('/grades', gradeRoutes);
router.use('/groups', groupRoutes);

module.exports = router;
