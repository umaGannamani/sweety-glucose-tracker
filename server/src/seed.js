
const bcrypt = require("bcrypt");
const { pool } = require("./config/db");

const seedDatabase = async () => {
  try {
    console.log("Starting Sweety database seeding...");

    // Get today's date from PostgreSQL
    const dateResult = await pool.query(
      "SELECT CURRENT_DATE::text AS today"
    );

    const today = dateResult.rows[0].today;

    // Demo account details
    const name = "Sweety Demo User";
    const email = "demo@sweety.com";
    const password = "Demo@12345";

    // Hash the demo password
    const hashedPassword = await bcrypt.hash(password, 12);

    // Create the demo user or update the existing demo account
    const userResult = await pool.query(
      `INSERT INTO users (name, email, password)
       VALUES ($1, $2, $3)
       ON CONFLICT (email)
       DO UPDATE SET
         name = EXCLUDED.name,
         password = EXCLUDED.password
       RETURNING id, name, email`,
      [name, email, hashedPassword]
    );

    const demoUser = userResult.rows[0];

    console.log(`Demo user ready: ${demoUser.email}`);

    // Four sample readings for today
    const sampleReadings = [
      {
        time_slot: "Morning (fasting)",
        glucose_value: 110,
      },
      {
        time_slot: "After breakfast",
        glucose_value: 145,
      },
      {
        time_slot: "After lunch",
        glucose_value: 160,
      },
      {
        time_slot: "After dinner",
        glucose_value: 130,
      },
    ];

    // Insert readings without creating duplicates
    for (const reading of sampleReadings) {
      await pool.query(
        `INSERT INTO readings
          (user_id, reading_date, time_slot, glucose_value)
         VALUES ($1, $2, $3, $4)
         ON CONFLICT (user_id, reading_date, time_slot)
         DO UPDATE SET
           glucose_value = EXCLUDED.glucose_value`,
        [
          demoUser.id,
          today,
          reading.time_slot,
          reading.glucose_value,
        ]
      );
    }

    console.log("Sample readings created successfully!");
    console.log("-----------------------------------");
    console.log("Demo login details:");
    console.log("Email: demo@sweety.com");
    console.log("Password: Demo@12345");
    console.log("-----------------------------------");
    console.log("Database seeding completed!");
  } catch (error) {
    console.error("Database seeding failed:", error);
    process.exitCode = 1;
  } finally {
    await pool.end();
  }
};

seedDatabase();