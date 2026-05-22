import { Request, Response } from "express";
import { pool } from "../../../shared/databases/client";
import { tables } from "../../../shared/databases/tables";

export const deleteApiKey = async (
  req: Request,
  res: Response,
): Promise<void> => {
  try {
    const { keyId } = req.params;

    if (!keyId || typeof keyId !== "string") {
      res.status(400).json({ error: "keyId is required" });
      return;
    }

    const result = await pool.query(
      `DELETE FROM ${tables.API_KEYS} WHERE key_id = $1 RETURNING key_id`,
      [keyId],
    );

    if (result.rowCount === 0) {
      res.status(404).json({ error: "API key not found" });
      return;
    }

    res.status(200).json({ success: true });
  } catch (error) {
    console.error("Error deleting API key:", error);
    res.status(500).json({ error: "Could not delete API key" });
  }
};
