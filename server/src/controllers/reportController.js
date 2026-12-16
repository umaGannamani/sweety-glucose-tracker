
const { pool } = require("../config/db");

// DAILY REPORT
const getDailyReport = async (req, res) => {
  try {
    const userId = req.user.id;
    const { date } = req.query;

    const reportDate =
      date || new Date().toISOString().slice(0, 10);

    if (!/^\d{4}-\d{2}-\d{2}$/.test(reportDate)) {
      return res.status(400).json({
        success: false,
        message: "Date must be in YYYY-MM-DD format.",
      });
    }

    const readingsResult = await pool.query(
      `SELECT id, reading_date::text AS reading_date, time_slot, glucose_value
       FROM readings
       WHERE user_id = $1 AND reading_date = $2
       ORDER BY
         CASE time_slot
           WHEN 'Morning (fasting)' THEN 1
           WHEN 'After breakfast' THEN 2
           WHEN 'After lunch' THEN 3
           WHEN 'After dinner' THEN 4
         END`,
      [userId, reportDate]
    );

    const statsResult = await pool.query(
      `SELECT
         MAX(glucose_value) AS high,
         MIN(glucose_value) AS low,
         ROUND(AVG(glucose_value), 1) AS average,
         COUNT(*)::int AS count
       FROM readings
       WHERE user_id = $1 AND reading_date = $2`,
      [userId, reportDate]
    );

    return res.status(200).json({
      success: true,
      reportType: "daily",
      date: reportDate,
      statistics: statsResult.rows[0],
      readings: readingsResult.rows,
    });
  } catch (error) {
    console.error("Daily report error:", error.message);

    return res.status(500).json({
      success: false,
      message: "Failed to generate daily report.",
    });
  }
};

// MONTH-TO-DATE REPORT
const getMonthToDateReport = async (req, res) => {
  try {
    const userId = req.user.id;

    const result = await pool.query(
      `SELECT
         MAX(glucose_value) AS high,
         MIN(glucose_value) AS low,
         ROUND(AVG(glucose_value), 1) AS average,
         COUNT(*)::int AS count
       FROM readings
       WHERE user_id = $1
       AND reading_date >= DATE_TRUNC('month', CURRENT_DATE)::date
       AND reading_date <= CURRENT_DATE`,
      [userId]
    );

    return res.status(200).json({
      success: true,
      reportType: "month-to-date",
      statistics: result.rows[0],
    });
  } catch (error) {
    console.error("Month-to-date report error:", error.message);

    return res.status(500).json({
      success: false,
      message: "Failed to generate month-to-date report.",
    });
  }
};

// PREVIOUS FULL-MONTH REPORT
const getPreviousMonthReport = async (req, res) => {
  try {
    const userId = req.user.id;

    const result = await pool.query(
      `SELECT
         MAX(glucose_value) AS high,
         MIN(glucose_value) AS low,
         ROUND(AVG(glucose_value), 1) AS average,
         COUNT(*)::int AS count
       FROM readings
       WHERE user_id = $1
       AND reading_date >=
           (DATE_TRUNC('month', CURRENT_DATE) - INTERVAL '1 month')::date
       AND reading_date <
           DATE_TRUNC('month', CURRENT_DATE)::date`,
      [userId]
    );

    return res.status(200).json({
      success: true,
      reportType: "previous-full-month",
      statistics: result.rows[0],
    });
  } catch (error) {
    console.error("Previous month report error:", error.message);

    return res.status(500).json({
      success: false,
      message: "Failed to generate previous-month report.",
    });
  }
};

module.exports = {
  getDailyReport,
  getMonthToDateReport,
  getPreviousMonthReport,
};
