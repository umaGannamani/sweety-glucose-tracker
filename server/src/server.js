
require("dotenv").config();

const express = require("express");
const cors = require("cors");
const { testConnection } = require("./config/db");

const authRoutes = require("./routes/authRoutes");
const readingRoutes = require("./routes/readingRoutes");
const reportRoutes = require("./routes/reportRoutes");

const app = express();

app.use(cors());
app.use(express.json());

app.use("/api/auth", authRoutes);
app.use("/api/readings", readingRoutes);
app.use("/api/reports", reportRoutes);


app.get("/", (req, res) => {
  res.json({
    success: true,
    message: "Sweety API is running!",
  });
});

const PORT = process.env.PORT || 5000;

const startServer = async () => {
  const connected = await testConnection();

  if (!connected) {
    console.error("Database unavailable. Server not started.");
    process.exit(1);
  }

  app.listen(PORT, () => {
    console.log(`Sweety server running on port ${PORT}`);
  });
};

startServer();
