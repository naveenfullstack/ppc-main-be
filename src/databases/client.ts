import 'dotenv/config';
import { Pool } from "pg";

// PostgreSQL Connection Pool
export const pool = new Pool({
  host: process.env.DB_HOST || "localhost",
  port: parseInt(process.env.DB_PORT || "5432"),
  database: process.env.DB_NAME || "pepcut",
  user: process.env.DB_USER || "postgres",
  password: process.env.DB_PASSWORD || "postgres",
});

// Test connection
pool.on("error", (err: Error) => {
  console.error("Unexpected error on idle client", err);
});

export default pool;
