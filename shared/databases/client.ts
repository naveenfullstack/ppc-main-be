import "dotenv/config";
import { Pool } from "pg";

const env = (process.env.ENV || process.env.NODE_ENV || "").toLowerCase();
const isProd = env === "prod" || env === "production";

if (isProd && !process.env.DATABASE_URL?.trim()) {
  throw new Error("DATABASE_URL is required in production environment");
}

export const pool = isProd
  ? new Pool({
      connectionString: process.env.DATABASE_URL,
      ssl: {
        rejectUnauthorized: false,
      },
    })
  : new Pool({
      host: process.env.DB_HOST || "localhost",
      port: parseInt(process.env.DB_PORT || "5432"),
      database: process.env.DB_NAME || "pepcut",
      user: process.env.DB_USER || "postgres",
      password: process.env.DB_PASSWORD || "postgres",
    });

// Optional logging
pool.on("error", (err: Error) => {
  console.error("Unexpected error on idle client", err);
});

export default pool;
