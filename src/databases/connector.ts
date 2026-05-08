import { pool } from "./client";

/**
 * Thin PostgreSQL Connection Layer
 * Use like: query(sql, params)
 * Similar to: client.query(sql, params) in PostgreSQL
 */

// Execute raw SQL query
export async function query<T = any>(
  sql: string,
  params?: any[]
): Promise<T[]> {
  try {
    const result = await pool.query(sql, params);
    return result.rows as T[];
  } catch (error) {
    console.error(`DB Error [QUERY]:`, error);
    throw error;
  }
}

// Get single row by ID
export async function get<T = any>(
  tableName: string,
  key: Record<string, any>
): Promise<T | null> {
  try {
    const keyColumn = Object.keys(key)[0];
    const keyValue = Object.values(key)[0];
    
    const result = await pool.query(
      `SELECT * FROM ${tableName} WHERE ${keyColumn} = $1`,
      [keyValue]
    );
    return (result.rows[0] as T) || null;
  } catch (error) {
    console.error(`DB Error [GET ${tableName}]:`, error);
    throw error;
  }
}

// Insert item
export async function put<T extends Record<string, any> = any>(
  tableName: string,
  item: T
): Promise<T> {
  try {
    const columns = Object.keys(item);
    const values = Object.values(item);
    const placeholders = columns.map((_, i) => `$${i + 1}`).join(", ");
    
    const sql = `INSERT INTO ${tableName} (${columns.join(", ")}) VALUES (${placeholders}) RETURNING *`;
    
    const result = await pool.query(sql, values);
    return result.rows[0] as T;
  } catch (error) {
    console.error(`DB Error [PUT ${tableName}]:`, error);
    throw error;
  }
}

// Update item
export async function update<T = any>(
  tableName: string,
  key: Record<string, any>,
  updates: Record<string, any>
): Promise<T> {
  try {
    const keyColumn = Object.keys(key)[0];
    const keyValue = Object.values(key)[0];
    
    const setClause = Object.keys(updates)
      .map((col, i) => `${col} = $${i + 1}`)
      .join(", ");
    
    const values = [...Object.values(updates), keyValue];
    
    const sql = `UPDATE ${tableName} SET ${setClause} WHERE ${keyColumn} = $${Object.keys(updates).length + 1} RETURNING *`;
    
    const result = await pool.query(sql, values);
    return result.rows[0] as T;
  } catch (error) {
    console.error(`DB Error [UPDATE ${tableName}]:`, error);
    throw error;
  }
}

// Delete item
export async function remove(
  tableName: string,
  key: Record<string, any>
): Promise<void> {
  try {
    const keyColumn = Object.keys(key)[0];
    const keyValue = Object.values(key)[0];
    
    await pool.query(
      `DELETE FROM ${tableName} WHERE ${keyColumn} = $1`,
      [keyValue]
    );
  } catch (error) {
    console.error(`DB Error [DELETE ${tableName}]:`, error);
    throw error;
  }
}

// Scan/Select all rows from table
export async function scan<T = any>(
  tableName: string,
  limit?: number
): Promise<T[]> {
  try {
    let sql = `SELECT * FROM ${tableName}`;
    const params: any[] = [];
    
    if (limit) {
      sql += ` LIMIT $1`;
      params.push(limit);
    }
    
    const result = await pool.query(sql, params);
    return (result.rows as T[]) || [];
  } catch (error) {
    console.error(`DB Error [SCAN ${tableName}]:`, error);
    throw error;
  }
}
