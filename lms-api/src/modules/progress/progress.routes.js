const router = require("express").Router();
const controller = require("./progress.controller");
const { auth } = require("../../middlewares/auth");

router.post("/complete-lesson", auth, controller.completeLesson);
router.get("/me", auth, controller.myProgress);

module.exports = router;
