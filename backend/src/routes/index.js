const express = require('express');
const db = require('../config/db');
const { sendSuccess } = require('../utils/response');

const authRoutes = require('./authRoutes');
const userRoutes = require('./userRoutes');
const courseRoutes = require('./courseRoutes');
const enrollmentRoutes = require('./enrollmentRoutes');
const sectionRoutes = require('./sectionRoutes');
const postRoutes = require('./postRoutes');
const commentRoutes = require('./commentRoutes');
const submissionRoutes = require('./submissionRoutes');
const gradeRoutes = require('./gradeRoutes');
const groupRoutes = require('./groupRoutes');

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
