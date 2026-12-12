const { enrollmentRepository, courseRepository, userRepository } = require('../repositories');
const AppError = require('../utils/AppError');
const asyncHandler = require('../utils/asyncHandler');
const { sendSuccess } = require('../utils/response');
const { isUUID } = require('../utils/validators');

const getEnrollments = asyncHandler(async (req, res) => {
  const courseId = req.params.courseId || req.query.course_id;
  const accountId = req.query.account_id;
  const role = req.query.role;

  if (courseId && !isUUID(courseId)) {
    throw new AppError('Format course_id harus berupa UUID yang valid.', 400);
  }
  if (accountId && !isUUID(accountId)) {
    throw new AppError('Format account_id harus berupa UUID yang valid.', 400);
  }

  const enrollments = await enrollmentRepository.findAll({ courseId, accountId, role });

  return sendSuccess(res, {
    message: 'Daftar enrollment berhasil diambil.',
    data: enrollments,
  });
});

const enrollUser = asyncHandler(async (req, res) => {
  const course_id = req.params.courseId || req.body.course_id;
  const targetAccountId = req.body.account_id || req.user.account_id;

  if (!course_id || !isUUID(course_id)) {
    throw new AppError('Field course_id wajib diisi dengan UUID yang valid.', 400);
  }
  if (!isUUID(targetAccountId)) {
    throw new AppError('Field account_id harus berupa UUID yang valid.', 400);
  }

  if (req.user.role === 'student' && targetAccountId !== req.user.account_id) {
    throw new AppError('Mahasiswa hanya dapat mendaftarkan akunnya sendiri ke dalam course.', 403);
  }

  const courseExists = await courseRepository.existsById(course_id);
  if (!courseExists) {
    throw new AppError('Course tidak ditemukan.', 404);
  }

  const userExists = await userRepository.existsById(targetAccountId);
  if (!userExists) {
    throw new AppError('Pengguna yang akan didaftarkan tidak ditemukan.', 404);
  }

  const alreadyEnrolled = await enrollmentRepository.existsByAccountAndCourse(
    targetAccountId,
    course_id
  );
  if (alreadyEnrolled) {
    throw new AppError('Pengguna sudah terdaftar di dalam course ini.', 409);
  }

  const enrollment = await enrollmentRepository.create({
    account_id: targetAccountId,
    course_id,
  });

  return sendSuccess(res, {
    statusCode: 201,
    message: 'Berhasil mendaftarkan pengguna ke dalam course.',
    data: enrollment,
  });
});

const unenrollUser = asyncHandler(async (req, res) => {
  const { enrollmentId } = req.params;

  const enrollment = await enrollmentRepository.findById(enrollmentId);
  if (!enrollment) {
    throw new AppError('Data enrollment tidak ditemukan.', 404);
  }

  if (req.user.role === 'student' && enrollment.account_id !== req.user.account_id) {
    throw new AppError('Anda tidak memiliki izin untuk menghapus enrollment pengguna lain.', 403);
  }

  await enrollmentRepository.remove(enrollmentId);

  return sendSuccess(res, {
    message: 'Enrollment berhasil dihapus.',
    data: enrollment,
  });
});

module.exports = {
  getEnrollments,
  enrollUser,
  unenrollUser,
};
