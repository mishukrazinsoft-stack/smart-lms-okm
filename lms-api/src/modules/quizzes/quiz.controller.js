const asyncHandler = require("../../utils/asyncHandler");
const service = require("./quiz.service");

const createQuiz = asyncHandler(async (req, res) => {
  const result = await service.createQuiz(req.params.courseId, req.body);
  res.status(201).json({ success: true, data: result });
});

const addQuestion = asyncHandler(async (req, res) => {
  const result = await service.addQuestion(req.params.quizId, req.body);
  res.status(201).json({ success: true, data: result });
});

const submitQuiz = asyncHandler(async (req, res) => {
  const result = await service.submitQuiz(req.user.id, req.params.quizId, req.body);
  res.status(201).json({ success: true, data: result });
});

module.exports = {
  createQuiz,
  addQuestion,
  submitQuiz
};
