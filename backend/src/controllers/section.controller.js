const { sectionRepository, courseRepository } = require('../repositories');
const AppError = require('../utils/AppError');
const asyncHandler = require('../utils/asyncHandler');
const { sendSuccess } = require('../utils/response');
const { isUUID } = require('../utils/validators');

const getSections = asyncHandler(async (req, res) => {
  const courseId = req.params.courseId || req.query.course_id;

  if (courseId && !isUUID(courseId)) {
    throw new AppError('Format course_id harus berupa UUID yang valid.', 400);
  }

  const sections = await sectionRepository.findAll({ courseId });

  return sendSuccess(res, {
    message: 'Daftar section berhasil diambil.',
    data: sections,
  });
});

const getSectionById = asyncHandler(async (req, res) => {
  const section = await sectionRepository.findByIdWithPosts(req.params.sectionId);

  if (!section) {
    throw new AppError('Section tidak ditemukan.', 404);
  }

  return sendSuccess(res, {
    message: 'Detail section berhasil diambil.',
    data: section,
  });
});

const createSection = asyncHandler(async (req, res) => {
  const course_id = req.params.courseId || req.body.course_id;
  const { section_name } = req.body;

  if (!course_id || !isUUID(course_id)) {
    throw new AppError('Field course_id wajib diisi dengan UUID yang valid.', 400);
  }

  const courseExists = await courseRepository.existsById(course_id);
  if (!courseExists) {
    throw new AppError('Course tidak ditemukan.', 404);
  }

  const section = await sectionRepository.create({
    course_id,
    section_name: section_name.trim(),
  });

  return sendSuccess(res, {
    statusCode: 201,
    message: 'Section baru berhasil dibuat.',
    data: section,
  });
});

const updateSection = asyncHandler(async (req, res) => {
  const { section_name } = req.body;

  const updated = await sectionRepository.update(req.params.sectionId, {
    section_name: section_name ? section_name.trim() : null,
  });

  if (!updated) {
    throw new AppError('Section tidak ditemukan.', 404);
  }

  return sendSuccess(res, {
    message: 'Section berhasil diperbarui.',
    data: updated,
  });
});

const deleteSection = asyncHandler(async (req, res) => {
  const deleted = await sectionRepository.remove(req.params.sectionId);

  if (!deleted) {
    throw new AppError('Section tidak ditemukan.', 404);
  }

  return sendSuccess(res, {
    message: 'Section berhasil dihapus.',
    data: deleted,
  });
});

module.exports = {
  getSections,
  getSectionById,
  createSection,
  updateSection,
  deleteSection,
};
