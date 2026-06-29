const asyncHandler = require("../../utils/asyncHandler");
const service = require("./progress.service");

const completeLesson = asyncHandler(async (req, res) => {
  const result = await service.completeLesson(req.user.id, req.body.lessonId);
  res.status(201).json({ success: true, data: result });
});

const myProgress = asyncHandler(async (req, res) => {
  const result = await service.myProgress(req.user.id, req.query.courseId);
  res.json({ success: true, data: result });
});

module.exports = {
  completeLesson,
  myProgress
};
