const router = require("express").Router();
const controller = require("./enrollment.controller");
const { auth } = require("../../middlewares/auth");

router.post("/:courseId", auth, controller.enroll);
router.get("/me/list", auth, controller.myEnrollments);

module.exports = router;
