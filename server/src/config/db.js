
require("dotenv").config();

const { Pool } = require("pg");

const pool = new Pool({
  connectionString: process.env.DATABASE_URL,
  ssl: {
    rejectUnauthorized: false,
  },
});

pool.on("connect", () => {
  console.log("PostgreSQL connected successfully!");
});

pool.on("error", (error) => {
  console.error("PostgreSQL error:", error.message);
});

// Test database connection
const testConnection = async () => {
  try {
    const result = await pool.query(
      "SELECT current_database(), NOW()"
    );

    console.log("Database:", result.rows[0].current_database);
    console.log("Server time:", result.rows[0].now);

    return true;
  } catch (error) {
    console.error("Database connection failed:", error.message);
    return false;
  }
};

module.exports = { pool, testConnection };
