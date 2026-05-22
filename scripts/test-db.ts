import 'dotenv/config';
import { pool } from "../shared/databases/client";

async function testConnection(): Promise<void> {
  console.log("🔍 Testing PostgreSQL connection...\n");

  const isProd =
    process.env.ENV === "prod" ||
    process.env.NODE_ENV === "production";

  console.log("Environment:", isProd ? "PRODUCTION" : "DEVELOPMENT");

  if (!isProd) {
    console.log("\nConnection parameters:");
    console.log(`  Host: ${process.env.DB_HOST}`);
    console.log(`  Port: ${process.env.DB_PORT}`);
    console.log(`  Database: ${process.env.DB_NAME}`);
    console.log(`  User: ${process.env.DB_USER}`);
    console.log(`  Password: ${process.env.DB_PASSWORD}`);
  } else {
    console.log("\nConnection parameters:");
    console.log(`  Using: DATABASE_URL (hidden for security)`);
  }

  try {
    const result = await pool.query("SELECT NOW(), version();");

    console.log("\n✅ Connection successful!\n");
    console.log("PostgreSQL Version:", result.rows[0].version);
    console.log("Current Time:", result.rows[0].now);

  } catch (error: any) {
    console.error("\n❌ Connection failed!\n");
    console.error("Error:", error.message);

    if (error.code === "28P01") {
      console.error("\n⚠️ Password authentication failed.");
      console.error("Check:");
      console.error("  1. DB credentials are correct");
      console.error("  2. DATABASE_URL or .env values are valid");
      console.error("  3. User exists in PostgreSQL/Supabase");
    }

    if (error.code === "ECONNREFUSED") {
      console.error("\n⚠️ Cannot connect to PostgreSQL.");
      console.error("Check:");
      console.error("  1. DB host is correct");
      console.error("  2. Port 5432 is open");
      console.error("  3. Database is running");
    }

    if (error.code === "ENOTFOUND") {
      console.error("\n⚠️ Host not found.");
      console.error("Check DATABASE_URL or DB_HOST format (no https://)");
    }

  } finally {
    await pool.end();
  }
}

testConnection();