const router = require("express").Router();
const controller = require("./course.controller");
const { auth, requireRoles } = require("../../middlewares/auth");

router.get("/", controller.listCourses);
router.post("/", auth, requireRoles("ADMIN", "INSTRUCTOR"), controller.createCourse);
router.get("/:id", controller.getCourse);
router.post("/:id/modules", auth, requireRoles("ADMIN", "INSTRUCTOR"), controller.addModule);
router.post("/:id/lessons", auth, requireRoles("ADMIN", "INSTRUCTOR"), controller.addLesson);

module.exports = router;
