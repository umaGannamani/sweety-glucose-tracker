
const express = require("express");
const router = express.Router();

const authMiddleware = require("../middleware/authMiddleware");

const {
  getDailyReport,
  getMonthToDateReport,
  getPreviousMonthReport,
  getGlucoseTrends,
} = require("../controllers/reportController");

// Daily report
router.get("/daily", authMiddleware, getDailyReport);

// Current month report
router.get("/month-to-date", authMiddleware, getMonthToDateReport);

// Previous full month report
router.get("/previous-month", authMiddleware, getPreviousMonthReport);

// Glucose trends
router.get("/trends", authMiddleware, getGlucoseTrends);

module.exports = router;
