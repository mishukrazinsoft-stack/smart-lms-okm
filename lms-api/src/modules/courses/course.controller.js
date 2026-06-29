const asyncHandler = require("../../utils/asyncHandler");
const service = require("./course.service");

const listCourses = asyncHandler(async (req, res) => {
  const result = await service.listCourses(req.query);
  res.json({ success: true, data: result });
});

const createCourse = asyncHandler(async (req, res) => {
  const result = await service.createCourse(req.body, req.user.id);
  res.status(201).json({ success: true, data: result });
});

const getCourse = asyncHandler(async (req, res) => {
  const result = await service.getCourse(req.params.id);
  res.json({ success: true, data: result });
});

const addModule = asyncHandler(async (req, res) => {
  const result = await service.addModule(req.params.id, req.body);
  res.status(201).json({ success: true, data: result });
});

const addLesson = asyncHandler(async (req, res) => {
  const result = await service.addLesson(req.params.id, req.body);
  res.status(201).json({ success: true, data: result });
});

module.exports = {
  listCourses,
  createCourse,
  getCourse,
  addModule,
  addLesson
};
