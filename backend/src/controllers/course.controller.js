const { courseRepository } = require('../repositories');
const AppError = require('../utils/AppError');
const asyncHandler = require('../utils/asyncHandler');
const { sendSuccess } = require('../utils/response');
const { parsePagination } = require('../utils/validators');

const getAllCourses = asyncHandler(async (req, res) => {
  const { page, limit, offset } = parsePagination(req.query);
  const { search } = req.query;

  const { rows, total } = await courseRepository.findAll({ search, limit, offset });

  return sendSuccess(res, {
    message: 'Daftar mata kuliah / course berhasil diambil.',
    data: rows,
    meta: {
      page,
      limit,
      total,
      totalPages: Math.ceil(total / limit),
    },
  });
});

const getMyCourses = asyncHandler(async (req, res) => {
  const courses = await courseRepository.findByEnrolledUser(req.user.account_id);

  return sendSuccess(res, {
    message: 'Daftar course yang diikuti berhasil diambil.',
    data: courses,
  });
});

const getCourseById = asyncHandler(async (req, res) => {
  const course = await courseRepository.findByIdWithDetails(req.params.courseId);

  if (!course) {
    throw new AppError('Course tidak ditemukan.', 404);
  }

  return sendSuccess(res, {
    message: 'Detail course berhasil diambil.',
    data: course,
  });
});

const createCourse = asyncHandler(async (req, res) => {
  const { course_name, course_code, description = null, auto_enroll = true } = req.body;

  const course = await courseRepository.create({
    course_name: course_name.trim(),
    course_code: course_code.trim().toUpperCase(),
    description,
    autoEnrollAccountId: auto_enroll && req.user.role === 'teacher' ? req.user.account_id : null,
  });

  return sendSuccess(res, {
    statusCode: 201,
    message: 'Course baru berhasil dibuat.',
    data: course,
  });
});

const updateCourse = asyncHandler(async (req, res) => {
  const { course_name, course_code, description } = req.body;

  const course = await courseRepository.update(req.params.courseId, {
    course_name: course_name ? course_name.trim() : null,
    course_code: course_code ? course_code.trim().toUpperCase() : null,
    description: description !== undefined ? description : null,
  });

  if (!course) {
    throw new AppError('Course tidak ditemukan.', 404);
  }

  return sendSuccess(res, {
    message: 'Course berhasil diperbarui.',
    data: course,
  });
});

const deleteCourse = asyncHandler(async (req, res) => {
  const deleted = await courseRepository.remove(req.params.courseId);

  if (!deleted) {
    throw new AppError('Course tidak ditemukan.', 404);
  }

  return sendSuccess(res, {
    message: 'Course beserta seluruh data terkait berhasil dihapus.',
    data: deleted,
  });
});

module.exports = {
  getAllCourses,
  getMyCourses,
  getCourseById,
  createCourse,
  updateCourse,
  deleteCourse,
};
