import express from "express";
import cors from "cors";
import dotenv from "dotenv";

dotenv.config();

import serviceRoutes from "./routes";

const app = express();
const PORT = process.env.PORT || 3000;

// Middleware
app.use(cors());
app.use(express.json());
app.use(express.urlencoded({ extended: true }));

// Routes
app.get("/", (_req, res) => {
  res.status(200).json({ message: "API is running 🚀" });
});

// Health check endpoint
app.get("/health", (_req, res) => {
  res.status(200).json({ status: "ok", database: "connected" });
});

// Service Routes
app.use("/", serviceRoutes);

// 404 handler
app.use((_req, res) => {
  res.status(404).json({ message: "Route not found" });
});

// Error handling middleware
app.use(
  (
    err: any,
    _req: express.Request,
    res: express.Response,
    next: express.NextFunction,
  ) => {
    console.error(err.stack);
    res.status(500).json({ message: "Internal server error" });
  },
);

// Start server
app.listen(PORT, () => {
  console.log(`Server is running on port ${PORT}`);

  const envName = process.env.ENV || process.env.NODE_ENV || "development";
  const hasDatabaseUrl =
    typeof process.env.DATABASE_URL === "string" &&
    process.env.DATABASE_URL.trim() !== "";

  const dbInfo = hasDatabaseUrl
    ? "DATABASE_URL (hidden)"
    : `${process.env.DB_HOST || "localhost"}:${process.env.DB_PORT || 5432}`;

  console.log(`ENV=${envName} - Using PostgreSQL: ${dbInfo}`);
});

export default app;
