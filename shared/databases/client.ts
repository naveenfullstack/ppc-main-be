import 'dotenv/config';
import { Pool } from "pg";

const isProd = process.env.ENV === "prod" || process.env.NODE_ENV === "production";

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