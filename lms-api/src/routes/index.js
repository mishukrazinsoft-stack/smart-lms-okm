const router = require("express").Router();

router.use("/auth", require("../modules/auth/auth.routes"));
router.use("/courses", require("../modules/courses/course.routes"));
router.use("/enrollments", require("../modules/enrollments/enrollment.routes"));
router.use("/progress", require("../modules/progress/progress.routes"));
router.use("/quizzes", require("../modules/quizzes/quiz.routes"));
router.use("/smart", require("../modules/smart/smart.routes"));

module.exports = router;
