import { pool } from "../shared/databases/client";

interface Table {
  name: string;
  columns: {
    name: string;
    type: string;
    constraints?: string;
  }[];
}

// Define all tables and their columns
const TABLES: Table[] = [
  {
    name: "users",
    columns: [
      { name: "user_id", type: "VARCHAR(255)", constraints: "PRIMARY KEY" },
      { name: "first_name", type: "VARCHAR(255)" },
      { name: "last_name", type: "VARCHAR(255)" },
      { name: "email", type: "VARCHAR(255) UNIQUE" },
      { name: "password", type: "VARCHAR(255)" },
      {
        name: "created_at",
        type: "TIMESTAMP",
        constraints: "DEFAULT CURRENT_TIMESTAMP",
      },
      {
        name: "updated_at",
        type: "TIMESTAMP",
        constraints: "DEFAULT CURRENT_TIMESTAMP",
      },
      { name: "last_login", type: "TIMESTAMP" },
      { name: "is_blocked", type: "BOOLEAN", constraints: "DEFAULT FALSE" },
      { name: "workspaces", type: "TEXT[]" },
      { name: "country", type: "VARCHAR(255)" },
      { name: "city", type: "VARCHAR(255)" },
      { name: "zip_code", type: "VARCHAR(255)" },
      { name: "address", type: "VARCHAR(255)" },
      { name: "contact_number", type: "VARCHAR(255)" },
      { name: "s3_url", type: "TEXT" },
      { name: "asset_url", type: "TEXT" },
      { name: "old_passwords", type: "VARCHAR(255)[]" },
      {
        name: "two_step_enabled",
        type: "BOOLEAN",
        constraints: "DEFAULT FALSE",
      },
      { name: "otp", type: "VARCHAR(6)" },
      { name: "otp_expires_at", type: "TIMESTAMP" },
      { name: "otp_verified_at", type: "TIMESTAMP" },
      { name: "is_google_auth", type: "BOOLEAN" },
      { name: "profile_image", type: "TEXT" },
    ],
  },
  {
    name: "workspaces",
    columns: [
      { name: "workspace_id", type: "TEXT", constraints: "PRIMARY KEY" },
      { name: "subscription_id", type: "VARCHAR(255)" },
      { name: "s3_url", type: "TEXT" },
      { name: "company_name", type: "VARCHAR(255)" },
      { name: "business_balance", type: "NUMERIC" },
      { name: "business_currency", type: "VARCHAR(255)" },
      {
        name: "created_at",
        type: "TIMESTAMP",
        constraints: "DEFAULT CURRENT_TIMESTAMP",
      },
      {
        name: "updated_at",
        type: "TIMESTAMP",
        constraints: "DEFAULT CURRENT_TIMESTAMP",
      },
      { name: "super_admins", type: "TEXT[]" },
    ],
  },
  {
    name: "billing",
    columns: [
      { name: "billing_id", type: "TEXT", constraints: "PRIMARY KEY" },
      { name: "workspace_id", type: "TEXT" },
      { name: "account_credits", type: "BOOLEAN" },
      { name: "available_credits", type: "NUMERIC" },
      { name: "month_to_date_cost", type: "NUMERIC" },
      { name: "created_at", type: "TIMESTAMP" },
      { name: "updated_at", type: "TIMESTAMP" },
      { name: "last_credit_admin", type: "TEXT" },
      { name: "last_credit_update", type: "TIMESTAMP" },
      { name: "subscription_id", type: "TEXT" },
      { name: "plan_id", type: "TEXT" },
    ],
  },
  {
    name: "passwords",
    columns: [
      { name: "password_id", type: "TEXT", constraints: "PRIMARY KEY" },
      { name: "password", type: "TEXT" },
      { name: "url", type: "TEXT" },
      { name: "email", type: "TEXT" },
      { name: "workspace_id", type: "TEXT" },
      { name: "created_at", type: "TIMESTAMP" },
      { name: "updated_at", type: "TIMESTAMP" },
      { name: "username", type: "TEXT" },
      { name: "google_auth", type: "BOOLEAN" },
      { name: "notes", type: "TEXT" },
      { name: "tags", type: "TEXT[]" },
      { name: "backup_codes", type: "TEXT[]" },
      { name: "name", type: "TEXT" },
    ],
  },
  {
    name: "world_clock",
    columns: [
      { name: "widget_id", type: "TEXT", constraints: "PRIMARY KEY" },
      { name: "name", type: "TEXT" },
      { name: "workspace_id", type: "TEXT" },
      {
        name: "created_at",
        type: "TIMESTAMP",
        constraints: "DEFAULT CURRENT_TIMESTAMP",
      },
      { name: "country_name", type: "TEXT" },
      { name: "timezone", type: "TEXT" },
    ],
  },
  {
    name: "domain",
    columns: [
      { name: "domain_id", type: "TEXT", constraints: "PRIMARY KEY" },
      { name: "domain_name", type: "TEXT" },
      { name: "workspace_id", type: "TEXT" },
      { name: "zone_id", type: "TEXT" },
      { name: "pepcut_domain", type: "BOOLEAN" },
      { name: "active", type: "BOOLEAN" },
      {
        name: "created_at",
        type: "TIMESTAMP",
        constraints: "DEFAULT CURRENT_TIMESTAMP",
      },
      {
        name: "updated_at",
        type: "TIMESTAMP",
        constraints: "DEFAULT CURRENT_TIMESTAMP",
      },
    ],
  },
  {
    name: "folders",
    columns: [
      { name: "folder_id", type: "TEXT", constraints: "PRIMARY KEY" },
      { name: "folder_name", type: "TEXT" },
      { name: "workspace_id", type: "TEXT" },
      { name: "shared_urls", type: "TEXT[]" },
      { name: "parent_folder_id", type: "TEXT" },
      {
        name: "created_at",
        type: "TIMESTAMP",
        constraints: "DEFAULT CURRENT_TIMESTAMP",
      },
      {
        name: "updated_at",
        type: "TIMESTAMP",
        constraints: "DEFAULT CURRENT_TIMESTAMP",
      },
    ],
  },
  {
    name: "assets",
    columns: [
      { name: "asset_id", type: "TEXT", constraints: "PRIMARY KEY" },
      { name: "private", type: "BOOLEAN" },
      { name: "workspace_id", type: "TEXT" },
      { name: "size", type: "NUMERIC" },
      { name: "file_type", type: "TEXT" },
      { name: "file_id", type: "TEXT" },
      { name: "folder_id", type: "TEXT" },
      { name: "s3_url", type: "TEXT" },
      { name: "s3_key", type: "TEXT" },
      { name: "file_name", type: "TEXT" },
      {
        name: "created_at",
        type: "TIMESTAMP",
        constraints: "DEFAULT CURRENT_TIMESTAMP",
      },
      {
        name: "updated_at",
        type: "TIMESTAMP",
        constraints: "DEFAULT CURRENT_TIMESTAMP",
      },
      { name: "preview", type: "JSONB" },
    ],
  },
  {
    name: "collections",
    columns: [
      { name: "collection_id", type: "TEXT", constraints: "PRIMARY KEY" },
      { name: "name", type: "TEXT" },
      { name: "description", type: "TEXT" },
      { name: "workspace_id", type: "TEXT" },
      { name: "tags", type: "TEXT[]" },
      { name: "schema", type: "JSONB" },
      { name: "records", type: "JSONB" },
      { name: "send_email", type: "BOOLEAN" },
      { name: "receive_email", type: "TEXT" },
      {
        name: "created_at",
        type: "TIMESTAMP",
        constraints: "DEFAULT CURRENT_TIMESTAMP",
      },
      {
        name: "updated_at",
        type: "TIMESTAMP",
        constraints: "DEFAULT CURRENT_TIMESTAMP",
      },
    ],
  },
  {
    name: "api_keys",
    columns: [
      { name: "key_id", type: "TEXT", constraints: "PRIMARY KEY" },
      { name: "workspace_id", type: "TEXT" },
      { name: "key_name", type: "TEXT" },
      { name: "hashed_key", type: "TEXT" },
      { name: "expire_date", type: "TIMESTAMP" },
      { name: "is_active", type: "BOOLEAN" },
      { name: "created_at", type: "TIMESTAMP" },
      { name: "updated_at", type: "TIMESTAMP" },
    ],
  },
  {
    name: "categories",
    columns: [
      { name: "category_id", type: "TEXT", constraints: "PRIMARY KEY" },
      { name: "name", type: "TEXT" },
      { name : "is_income", type: "BOOLEAN" },
      { name: "workspace_id", type: "TEXT" },
      {
        name: "created_at",
        type: "TIMESTAMP",
        constraints: "DEFAULT CURRENT_TIMESTAMP",
      },
      {
        name: "updated_at",
        type: "TIMESTAMP",
        constraints: "DEFAULT CURRENT_TIMESTAMP",
      },
    ],
  },
];

// Check if table exists
async function tableExists(tableName: string): Promise<boolean> {
  try {
    const result = await pool.query(
      `SELECT EXISTS (
        SELECT FROM information_schema.tables 
        WHERE table_name = $1
      )`,
      [tableName],
    );
    return result.rows[0].exists;
  } catch (error) {
    console.error(`Error checking if table ${tableName} exists:`, error);
    return false;
  }
}

// Check if column exists
async function columnExists(
  tableName: string,
  columnName: string,
): Promise<boolean> {
  try {
    const result = await pool.query(
      `SELECT EXISTS (
        SELECT FROM information_schema.columns 
        WHERE table_name = $1 AND column_name = $2
      )`,
      [tableName, columnName],
    );
    return result.rows[0].exists;
  } catch (error) {
    console.error(`Error checking if column ${columnName} exists:`, error);
    return false;
  }
}

// Create table if it doesn't exist
async function createTableIfNotExists(table: Table): Promise<void> {
  const exists = await tableExists(table.name);

  if (exists) {
    console.log(`✓ Table "${table.name}" already exists`);

    // Add missing columns
    for (const column of table.columns) {
      const colExists = await columnExists(table.name, column.name);

      if (!colExists) {
        try {
          const constraints = column.constraints
            ? ` ${column.constraints}`
            : "";
          await pool.query(
            `ALTER TABLE ${table.name} ADD COLUMN ${column.name} ${column.type}${constraints}`,
          );
          console.log(
            `  ✓ Added column "${column.name}" to table "${table.name}"`,
          );
        } catch (error) {
          console.error(
            `  ✗ Error adding column "${column.name}" to table "${table.name}":`,
            error,
          );
        }
      } else {
        console.log(`  ✓ Column "${column.name}" already exists`);
      }
    }
  } else {
    try {
      const columnDefinitions = table.columns
        .map((col) => {
          const constraints = col.constraints ? ` ${col.constraints}` : "";
          return `${col.name} ${col.type}${constraints}`;
        })
        .join(", ");

      await pool.query(`CREATE TABLE ${table.name} (${columnDefinitions})`);
      console.log(`✓ Created table "${table.name}"`);

      table.columns.forEach((col) => {
        console.log(`  ✓ Added column "${col.name}"`);
      });
    } catch (error) {
      console.error(`✗ Error creating table "${table.name}":`, error);
    }
  }
}

// Main function
async function initializeDatabase(): Promise<void> {
  console.log("🔧 Database configuration starting...\n");

  try {
    // Test connection
    await pool.query("SELECT NOW()");
    console.log("✓ Connected to PostgreSQL\n");

    // Create tables
    for (const table of TABLES) {
      await createTableIfNotExists(table);
      console.log();
    }

    console.log("✅ Database configuration completed!\n");
  } catch (error) {
    console.error("❌ Database configuration failed:", error);
    process.exit(1);
  } finally {
    await pool.end();
  }
}

// Run the initialization
initializeDatabase();
