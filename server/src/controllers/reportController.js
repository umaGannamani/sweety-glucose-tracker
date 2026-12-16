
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

// GLUCOSE TRENDS REPORT
const getGlucoseTrends = async (req, res) => {
  try {
    const userId = req.user.id;
    const { type = "weekly", startDate, endDate, month } = req.query;

    const todayResult = await pool.query(
      "SELECT CURRENT_DATE::text AS today"
    );
    const today = todayResult.rows[0].today;

    let start;
    let end;

    if (type === "weekly") {
      const result = await pool.query(
        `SELECT
           (CURRENT_DATE - INTERVAL '6 days')::date::text AS start_date,
           CURRENT_DATE::text AS end_date`
      );

      start = result.rows[0].start_date;
      end = result.rows[0].end_date;
    } else if (type === "monthly") {
      if (!month || !/^\d{4}-\d{2}$/.test(month)) {
        return res.status(400).json({
          success: false,
          message: "Month must be in YYYY-MM format.",
        });
      }

      const result = await pool.query(
        `SELECT
           TO_DATE($1 || '-01', 'YYYY-MM-DD')::text AS start_date,
           (TO_DATE($1 || '-01', 'YYYY-MM-DD')
             + INTERVAL '1 month - 1 day')::date::text AS end_date`,
        [month]
      );

      start = result.rows[0].start_date;
      end = result.rows[0].end_date;

      if (start > today) {
        return res.status(400).json({
          success: false,
          message: "Future months cannot be selected.",
        });
      }

      if (end > today) {
        end = today;
      }
    } else if (type === "custom") {
      if (!startDate || !endDate) {
        return res.status(400).json({
          success: false,
          message: "Start date and end date are required.",
        });
      }

      const validDate = (value) => {
        if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) {
          return false;
        }

        const parsed = new Date(`${value}T00:00:00Z`);

        return (
          !Number.isNaN(parsed.getTime()) &&
          parsed.toISOString().slice(0, 10) === value
        );
      };

      if (!validDate(startDate) || !validDate(endDate)) {
        return res.status(400).json({
          success: false,
          message: "Dates must be valid YYYY-MM-DD values.",
        });
      }

      if (startDate > endDate) {
        return res.status(400).json({
          success: false,
          message: "Start date cannot be after end date.",
        });
      }

      if (endDate > today) {
        return res.status(400).json({
          success: false,
          message: "Future dates cannot be selected.",
        });
      }

      const startTime = new Date(`${startDate}T00:00:00Z`);
      const endTime = new Date(`${endDate}T00:00:00Z`);
      const days =
        (endTime - startTime) / (1000 * 60 * 60 * 24);

      if (days > 365) {
        return res.status(400).json({
          success: false,
          message: "Custom date range cannot exceed 366 days.",
        });
      }

      start = startDate;
      end = endDate;
    } else {
      return res.status(400).json({
        success: false,
        message: "Invalid trend type. Use weekly, monthly or custom.",
      });
    }

    const result = await pool.query(
      `SELECT
         reading_date::text AS date,
         ROUND(AVG(glucose_value), 1) AS average,
         MAX(glucose_value) AS high,
         MIN(glucose_value) AS low,
         COUNT(*)::int AS count
       FROM readings
       WHERE user_id = $1
         AND reading_date >= $2
         AND reading_date <= $3
       GROUP BY reading_date
       ORDER BY reading_date ASC`,
      [userId, start, end]
    );

    return res.status(200).json({
      success: true,
      reportType: "glucose-trends",
      trendType: type,
      startDate: start,
      endDate: end,
      count: result.rows.length,
      trends: result.rows,
    });
  } catch (error) {
    console.error("Glucose trends error:", error.message);

    return res.status(500).json({
      success: false,
      message: "Failed to generate glucose trends.",
    });
  }
};

module.exports = {
  getDailyReport,
  getMonthToDateReport,
  getPreviousMonthReport,
  getGlucoseTrends,
};
