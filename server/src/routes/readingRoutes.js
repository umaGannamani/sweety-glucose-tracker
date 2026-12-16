
const express = require("express");
const router = express.Router();

const authMiddleware = require("../middleware/authMiddleware");

const {
  createReading,
  getReadings,
  updateReading,
  deleteReading,
} = require("../controllers/readingController");

// Create reading
router.post("/", authMiddleware, createReading);

// Get all readings
router.get("/", authMiddleware, getReadings);

// Update reading
router.put("/:id", authMiddleware, updateReading);

// Delete reading
router.delete("/:id", authMiddleware, deleteReading);

module.exports = router;
