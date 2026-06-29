const asyncHandler = require("../../utils/asyncHandler");
const service = require("./enrollment.service");

const enroll = asyncHandler(async (req, res) => {
  const result = await service.enroll(req.user.id, req.params.courseId);
  res.status(201).json({ success: true, data: result });
});

const myEnrollments = asyncHandler(async (req, res) => {
  const result = await service.myEnrollments(req.user.id);
  res.json({ success: true, data: result });
});

module.exports = {
  enroll,
  myEnrollments
};
