
const express = require("express");
const router = express.Router();

const authMiddleware = require("../middleware/authMiddleware");

const {
  getDailyReport,
  getMonthToDateReport,
  getPreviousMonthReport,
} = require("../controllers/reportController");

// Daily report
router.get("/daily", authMiddleware, getDailyReport);

// Current month report
router.get("/month-to-date", authMiddleware, getMonthToDateReport);

// Previous full month report
router.get("/previous-month", authMiddleware, getPreviousMonthReport);

module.exports = router;
