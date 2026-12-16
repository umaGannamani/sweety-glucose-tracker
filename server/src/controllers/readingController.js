
const { pool } = require("../config/db");

const VALID_TIME_SLOTS = [
  "Morning (fasting)",
  "After breakfast",
  "After lunch",
  "After dinner",
];

// CREATE A BLOOD GLUCOSE READING

const createReading = async (req, res) => {
  let client;
  let transactionStarted = false;

  try {
    const { reading_date, time_slot, glucose_value } = req.body;
    const userId = req.user.id;

    // Required field validation
    if (
      !reading_date ||
      !time_slot ||
      glucose_value === undefined ||
      glucose_value === null ||
      glucose_value === ""
    ) {
      return res.status(400).json({
        success: false,
        message: "Reading date, time slot and glucose value are required.",
      });
    }

    // Validate date format
    if (!/^\d{4}-\d{2}-\d{2}$/.test(reading_date)) {
      return res.status(400).json({
        success: false,
        message: "Date must be in YYYY-MM-DD format.",
      });
    }

    const date = new Date(`${reading_date}T00:00:00.000Z`);

    if (
      Number.isNaN(date.getTime()) ||
      date.toISOString().slice(0, 10) !== reading_date
    ) {
      return res.status(400).json({
        success: false,
        message: "Please provide a valid reading date.",
      });
    }

    // Prevent future dates
    const today = new Date().toISOString().slice(0, 10);

    if (reading_date > today) {
      return res.status(400).json({
        success: false,
        message: "Future dates are not allowed.",
      });
    }

    // Validate time slot
    if (!VALID_TIME_SLOTS.includes(time_slot)) {
      return res.status(400).json({
        success: false,
        message: "Invalid time slot.",
      });
    }

    // Validate glucose value
    if (
      !Number.isInteger(glucose_value) ||
      glucose_value < 40 ||
      glucose_value > 600
    ) {
      return res.status(400).json({
        success: false,
        message: "Glucose value must be an integer between 40 and 600.",
      });
    }

    // Get a dedicated PostgreSQL connection
    client = await pool.connect();

    // Start transaction
    await client.query("BEGIN");
    transactionStarted = true;

    // Lock this user's readings for this particular date
    await client.query(
      `SELECT pg_advisory_xact_lock(
         hashtext($1::text),
         hashtext($2::text)
       )`,
      [userId, reading_date]
    );

    // Check maximum 4 readings per user per day
    const dailyCount = await client.query(
      `SELECT COUNT(*)::int AS count
       FROM readings
       WHERE user_id = $1 AND reading_date = $2`,
      [userId, reading_date]
    );

    if (dailyCount.rows[0].count >= 4) {
      await client.query("ROLLBACK");
      transactionStarted = false;

      return res.status(409).json({
        success: false,
        message: "Maximum 4 readings are allowed per day.",
      });
    }

    // Insert reading
    const result = await client.query(
      `INSERT INTO readings
       (user_id, reading_date, time_slot, glucose_value)
       VALUES ($1, $2, $3, $4)
       RETURNING
         id,
         reading_date::text AS reading_date,
         time_slot,
         glucose_value,
         created_at`,
      [userId, reading_date, time_slot, glucose_value]
    );

    // Commit transaction
    await client.query("COMMIT");
    transactionStarted = false;

    return res.status(201).json({
      success: true,
      message: "Glucose reading added successfully.",
      reading: result.rows[0],
    });

  } catch (error) {
    if (client && transactionStarted) {
      await client.query("ROLLBACK").catch(() => {});
      transactionStarted = false;
    }

    console.error("Create reading error:", error.message);

    if (error.code === "23505") {
      return res.status(409).json({
        success: false,
        message: "A reading already exists for this time slot on this date.",
      });
    }

    if (error.code === "23514") {
      return res.status(400).json({
        success: false,
        message: "Reading violates a database validation rule.",
      });
    }

    return res.status(500).json({
      success: false,
      message: "Failed to add glucose reading.",
    });

  } finally {
    if (client) {
      client.release();
    }
  }
};




// GET PAGINATED AND FILTERED READINGS FOR THE LOGGED-IN USER
const getReadings = async (req, res) => {
  try {
    const userId = req.user.id;

    const {
      page = "1",
      limit = "10",
      startDate,
      endDate,
      time_slot,
    } = req.query;

    // Validate pagination
    const currentPage = Number(page);
    const pageSize = Number(limit);

    if (
      !Number.isInteger(currentPage) ||
      currentPage < 1 ||
      !Number.isInteger(pageSize) ||
      pageSize < 1 ||
      pageSize > 100
    ) {
      return res.status(400).json({
        success: false,
        message: "Invalid pagination parameters.",
      });
    }

    // Validate date filters
    const isValidDate = (value) => {
      if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) {
        return false;
      }

      const date = new Date(`${value}T00:00:00.000Z`);

      return (
        !Number.isNaN(date.getTime()) &&
        date.toISOString().slice(0, 10) === value
      );
    };

    if (
      (startDate && !isValidDate(startDate)) ||
      (endDate && !isValidDate(endDate))
    ) {
      return res.status(400).json({
        success: false,
        message: "Invalid date filter. Use YYYY-MM-DD format.",
      });
    }

    if (startDate && endDate && startDate > endDate) {
      return res.status(400).json({
        success: false,
        message: "Start date cannot be after end date.",
      });
    }

    // Validate time slot
    if (time_slot && !VALID_TIME_SLOTS.includes(time_slot)) {
      return res.status(400).json({
        success: false,
        message: "Invalid time slot filter.",
      });
    }

    // Build secure parameterized filters
    const conditions = ["user_id = $1"];
    const values = [userId];

    if (startDate) {
      values.push(startDate);
      conditions.push(`reading_date >= $${values.length}`);
    }

    if (endDate) {
      values.push(endDate);
      conditions.push(`reading_date <= $${values.length}`);
    }

    if (time_slot) {
      values.push(time_slot);
      conditions.push(`time_slot = $${values.length}`);
    }

    const whereClause = conditions.join(" AND ");

    // Get total matching records
    const countResult = await pool.query(
      `SELECT COUNT(*)::int AS total
       FROM readings
       WHERE ${whereClause}`,
      values
    );

    const totalRecords = countResult.rows[0].total;
    const totalPages = Math.ceil(totalRecords / pageSize);

    // Calculate pagination offset
    const offset = (currentPage - 1) * pageSize;

    // Fetch only the requested page
    const readingsValues = [...values, pageSize, offset];

    const result = await pool.query(
      `SELECT
         id,
         reading_date::text AS reading_date,
         time_slot,
         glucose_value,
         created_at
       FROM readings
       WHERE ${whereClause}
       ORDER BY reading_date DESC, created_at DESC, id DESC
       LIMIT $${readingsValues.length - 1}
       OFFSET $${readingsValues.length}`,
      readingsValues
    );

    return res.status(200).json({
      success: true,
      count: totalRecords,
      readings: result.rows,
      pagination: {
        currentPage,
        pageSize,
        totalRecords,
        totalPages,
        hasNextPage: currentPage < totalPages,
        hasPreviousPage: currentPage > 1,
      },
    });
  } catch (error) {
    console.error("Get readings error:", error.message);

    return res.status(500).json({
      success: false,
      message: "Failed to retrieve glucose readings.",
    });
  }
};



// UPDATE A GLUCOSE READING


const updateReading = async (req, res) => {
  let client;
  let transactionStarted = false;

  try {
    const userId = req.user.id;
    const readingId = Number(req.params.id);

    const { reading_date, time_slot, glucose_value } = req.body;

    // 1. Validate reading ID
    if (!Number.isInteger(readingId) || readingId <= 0) {
      return res.status(400).json({
        success: false,
        message: "Invalid reading ID.",
      });
    }

    // 2. Validate required fields
    if (
      !reading_date ||
      !time_slot ||
      glucose_value === undefined ||
      glucose_value === null ||
      glucose_value === ""
    ) {
      return res.status(400).json({
        success: false,
        message: "Reading date, time slot and glucose value are required.",
      });
    }

    // 3. Validate date format
    if (!/^\d{4}-\d{2}-\d{2}$/.test(reading_date)) {
      return res.status(400).json({
        success: false,
        message: "Date must be in YYYY-MM-DD format.",
      });
    }

    const date = new Date(`${reading_date}T00:00:00.000Z`);

    if (
      Number.isNaN(date.getTime()) ||
      date.toISOString().slice(0, 10) !== reading_date
    ) {
      return res.status(400).json({
        success: false,
        message: "Please provide a valid reading date.",
      });
    }

    // 4. Prevent future dates
    const today = new Date().toISOString().slice(0, 10);

    if (reading_date > today) {
      return res.status(400).json({
        success: false,
        message: "Future dates are not allowed.",
      });
    }

    // 5. Validate time slot
    if (!VALID_TIME_SLOTS.includes(time_slot)) {
      return res.status(400).json({
        success: false,
        message: "Invalid time slot.",
      });
    }

    // 6. Validate glucose value
    if (
      !Number.isInteger(glucose_value) ||
      glucose_value < 40 ||
      glucose_value > 600
    ) {
      return res.status(400).json({
        success: false,
        message: "Glucose value must be an integer between 40 and 600.",
      });
    }

    // 7. Get dedicated PostgreSQL connection
    client = await pool.connect();

    // 8. Start transaction
    await client.query("BEGIN");
    transactionStarted = true;

    // 9. Lock the destination date for this user
    await client.query(
      `SELECT pg_advisory_xact_lock(
        hashtext($1::text),
        hashtext($2::text)
      )`,
      [userId, reading_date]
    );

    // 10. Verify reading belongs to logged-in user
    const existing = await client.query(
      `SELECT id, reading_date::text AS reading_date
       FROM readings
       WHERE id = $1 AND user_id = $2
       FOR UPDATE`,
      [readingId, userId]
    );

    if (existing.rows.length === 0) {
      await client.query("ROLLBACK");
      transactionStarted = false;

      return res.status(404).json({
        success: false,
        message: "Reading not found.",
      });
    }

    // 11. Check maximum 4 readings on destination date
    // Only needed when moving to another date
    if (existing.rows[0].reading_date !== reading_date) {
      const dailyCount = await client.query(
        `SELECT COUNT(*)::int AS count
         FROM readings
         WHERE user_id = $1
         AND reading_date = $2`,
        [userId, reading_date]
      );

      if (dailyCount.rows[0].count >= 4) {
        await client.query("ROLLBACK");
        transactionStarted = false;

        return res.status(409).json({
          success: false,
          message: "Maximum 4 readings are allowed per day.",
        });
      }
    }

    // 12. Check duplicate time slot
    const duplicate = await client.query(
      `SELECT id
       FROM readings
       WHERE user_id = $1
       AND reading_date = $2
       AND time_slot = $3
       AND id <> $4`,
      [userId, reading_date, time_slot, readingId]
    );

    if (duplicate.rows.length > 0) {
      await client.query("ROLLBACK");
      transactionStarted = false;

      return res.status(409).json({
        success: false,
        message: "A reading already exists for this time slot on this date.",
      });
    }

    // 13. Update reading
    const result = await client.query(
      `UPDATE readings
       SET reading_date = $1,
           time_slot = $2,
           glucose_value = $3,
           updated_at = CURRENT_TIMESTAMP
       WHERE id = $4 AND user_id = $5
       RETURNING
         id,
         reading_date::text AS reading_date,
         time_slot,
         glucose_value,
         created_at,
         updated_at`,
      [reading_date, time_slot, glucose_value, readingId, userId]
    );

    // 14. Commit transaction
    await client.query("COMMIT");
    transactionStarted = false;

    return res.status(200).json({
      success: true,
      message: "Glucose reading updated successfully.",
      reading: result.rows[0],
    });

  } catch (error) {
    if (client && transactionStarted) {
      await client.query("ROLLBACK").catch(() => {});
      transactionStarted = false;
    }

    console.error("Update reading error:", error.message);

    if (error.code === "23505") {
      return res.status(409).json({
        success: false,
        message: "A reading already exists for this time slot on this date.",
      });
    }

    return res.status(500).json({
      success: false,
      message: "Failed to update glucose reading.",
    });

  } finally {
    if (client) {
      client.release();
    }
  }
};




// DELETE A GLUCOSE READING
const deleteReading = async (req, res) => {
  try {
    const userId = req.user.id;
    const readingId = Number(req.params.id);

    if (!Number.isInteger(readingId) || readingId <= 0) {
      return res.status(400).json({
        success: false,
        message: "Invalid reading ID.",
      });
    }

    // Delete only if the reading belongs to logged-in user
    const result = await pool.query(
      `DELETE FROM readings
       WHERE id = $1 AND user_id = $2
       RETURNING id, reading_date, time_slot, glucose_value`,
      [readingId, userId]
    );

    if (result.rows.length === 0) {
      return res.status(404).json({
        success: false,
        message: "Reading not found.",
      });
    }

    return res.status(200).json({
      success: true,
      message: "Glucose reading deleted successfully.",
      deletedReading: result.rows[0],
    });
  } catch (error) {
    console.error("Delete reading error:", error.message);

    return res.status(500).json({
      success: false,
      message: "Failed to delete glucose reading.",
    });
  }
};


module.exports = {
  createReading,
  getReadings,
  updateReading,
  deleteReading,
};
