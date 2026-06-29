const router = require("express").Router();
const controller = require("./quiz.controller");
const { auth, requireRoles } = require("../../middlewares/auth");

router.post("/course/:courseId", auth, requireRoles("ADMIN", "INSTRUCTOR"), controller.createQuiz);
router.post("/:quizId/questions", auth, requireRoles("ADMIN", "INSTRUCTOR"), controller.addQuestion);
router.post("/:quizId/submit", auth, controller.submitQuiz);

module.exports = router;
