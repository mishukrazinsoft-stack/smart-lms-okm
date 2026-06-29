const asyncHandler = require("../../utils/asyncHandler");
const smartService = require("../../services/smartService");

const recommendationsMe = asyncHandler(async (req, res) => {
  const result = await smartService.getRecommendationsForStudent(req.user.id);
  res.json({ success: true, data: result });
});

const graphSummaryMe = asyncHandler(async (req, res) => {
  const result = await smartService.getStudentGraphSummary(req.user.id);
  res.json({ success: true, data: result });
});

module.exports = {
  recommendationsMe,
  graphSummaryMe
};
