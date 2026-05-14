import { pool } from "../shared/databases/client";

async function testConnection(): Promise<void> {
  console.log("🔍 Testing PostgreSQL connection...\n");
  
  console.log("Connection parameters:");
  console.log(`  Host: ${process.env.DB_HOST}`);
  console.log(`  Port: ${process.env.DB_PORT}`);
  console.log(`  Database: ${process.env.DB_NAME}`);
  console.log(`  User: ${process.env.DB_USER}`);
  console.log(`  Password: ${process.env.DB_PASSWORD}`);

  try {
    const result = await pool.query("SELECT NOW(), version();");
    console.log("✅ Connection successful!\n");
    console.log("PostgreSQL Version:", result.rows[0].version);
    console.log("Current Time:", result.rows[0].now);
  } catch (error: any) {
    console.error("❌ Connection failed!\n");
    console.error("Error:", error.message);
    
    if (error.code === "28P01") {
      console.error("\n⚠️  Password authentication failed.");
      console.error("Make sure:");
      console.error("  1. PostgreSQL is running");
      console.error("  2. The password in .env is correct");
      console.error("  3. The username exists in PostgreSQL");
    } else if (error.code === "ECONNREFUSED") {
      console.error("\n⚠️  Cannot connect to PostgreSQL.");
      console.error("Make sure:");
      console.error(`  1. PostgreSQL is running on ${process.env.DB_HOST}:${process.env.DB_PORT}`);
      console.error("  2. Port number is correct in .env");
    }
  } finally {
    await pool.end();
  }
}

testConnection();
