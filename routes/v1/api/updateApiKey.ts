import { Request, Response } from "express";
import { pool } from "../../../shared/databases/client";
import { tables } from "../../../shared/databases/tables";
import { mapApiKeyRow } from "./apiUtils";

export const updateApiKey = async (
  req: Request,
  res: Response,
): Promise<void> => {
  try {
    const { keyId } = req.params;
    const { name } = req.body;

    if (!keyId || typeof keyId !== "string") {
      res.status(400).json({ error: "keyId is required" });
      return;
    }

    if (!name || typeof name !== "string") {
      res.status(400).json({ error: "name is required and must be a string" });
      return;
    }

    const updatedAt = new Date();
    const result = await pool.query(
      `UPDATE ${tables.API_KEYS}
       SET key_name = $1,
           updated_at = $2
       WHERE key_id = $3
       RETURNING key_id, workspace_id, key_name, expire_date, is_active, created_at, updated_at`,
      [name, updatedAt, keyId],
    );

    if (result.rowCount === 0) {
      res.status(404).json({ error: "API key not found" });
      return;
    }

    res.status(200).json({ apiKey: mapApiKeyRow(result.rows[0]) });
  } catch (error) {
    console.error("Error updating API key:", error);
    res.status(500).json({ error: "Could not update API key" });
  }
};
