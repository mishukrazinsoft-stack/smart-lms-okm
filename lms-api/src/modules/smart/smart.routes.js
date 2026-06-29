const router = require("express").Router();
const controller = require("./smart.controller");
const { auth } = require("../../middlewares/auth");

router.get("/recommendations/me", auth, controller.recommendationsMe);
router.get("/graph/me", auth, controller.graphSummaryMe);

module.exports = router;
