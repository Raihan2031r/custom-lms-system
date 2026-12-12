const { gradeRepository, submissionRepository } = require('../repositories');
const AppError = require('../utils/AppError');
const asyncHandler = require('../utils/asyncHandler');
const { sendSuccess } = require('../utils/response');
const { isUUID } = require('../utils/validators');

const getGrades = asyncHandler(async (req, res) => {
  const { submission_id, post_id, account_id, course_id } = req.query;

  if (submission_id && !isUUID(submission_id)) {
    throw new AppError('Format submission_id harus berupa UUID yang valid.', 400);
  }
  if (post_id && !isUUID(post_id)) {
    throw new AppError('Format post_id harus berupa UUID yang valid.', 400);
  }
  if (course_id && !isUUID(course_id)) {
    throw new AppError('Format course_id harus berupa UUID yang valid.', 400);
  }

  let targetAccountId = account_id;
  if (req.user.role === 'student') {
    targetAccountId = req.user.account_id;
  } else if (account_id && !isUUID(account_id)) {
    throw new AppError('Format account_id harus berupa UUID yang valid.', 400);
  }

  const grades = await gradeRepository.findAll({
    submissionId: submission_id,
    postId: post_id,
    courseId: course_id,
    accountId: targetAccountId,
  });

  return sendSuccess(res, {
    message: 'Daftar nilai berhasil diambil.',
    data: grades,
  });
});

const getGradeById = asyncHandler(async (req, res) => {
  const gradeRecord = await gradeRepository.findByIdWithDetails(req.params.gradeId);

  if (!gradeRecord) {
    throw new AppError('Data nilai tidak ditemukan.', 404);
  }

  if (req.user.role === 'student' && gradeRecord.account_id !== req.user.account_id) {
    throw new AppError('Anda tidak memiliki izin untuk melihat nilai mahasiswa lain.', 403);
  }

  return sendSuccess(res, {
    message: 'Detail nilai berhasil diambil.',
    data: gradeRecord,
  });
});

const createGrade = asyncHandler(async (req, res) => {
  const { submission_id, grade, comment = null } = req.body;

  const submissionExists = await submissionRepository.existsById(submission_id);
  if (!submissionExists) {
    throw new AppError('Submission yang akan dinilai tidak ditemukan.', 404);
  }

  const existingGrade = await gradeRepository.findBySubmissionId(submission_id);
  if (existingGrade) {
    throw new AppError(
      `Submission ini sudah memiliki nilai (grade_id: ${existingGrade.grade_id}). Gunakan PUT /api/grades/${existingGrade.grade_id} untuk memperbarui nilai.`,
      409
    );
  }

  const created = await gradeRepository.create({
    submission_id,
    grade: Number(grade),
    comment,
  });

  return sendSuccess(res, {
    statusCode: 201,
    message: 'Nilai berhasil disimpan.',
    data: created,
  });
});

const updateGrade = asyncHandler(async (req, res) => {
  const { grade, comment } = req.body;

  const updated = await gradeRepository.update(req.params.gradeId, {
    grade: grade !== undefined ? Number(grade) : null,
    comment: comment !== undefined ? comment : null,
  });

  if (!updated) {
    throw new AppError('Data nilai tidak ditemukan.', 404);
  }

  return sendSuccess(res, {
    message: 'Nilai berhasil diperbarui.',
    data: updated,
  });
});

const deleteGrade = asyncHandler(async (req, res) => {
  const deleted = await gradeRepository.remove(req.params.gradeId);

  if (!deleted) {
    throw new AppError('Data nilai tidak ditemukan.', 404);
  }

  return sendSuccess(res, {
    message: 'Data nilai berhasil dihapus.',
    data: deleted,
  });
});

module.exports = {
  getGrades,
  getGradeById,
  createGrade,
  updateGrade,
  deleteGrade,
};
