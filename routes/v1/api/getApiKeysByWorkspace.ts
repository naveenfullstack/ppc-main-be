import { Request, Response } from "express";
import { pool } from "../../../shared/databases/client";
import { tables } from "../../../shared/databases/tables";
import { mapApiKeyRow } from "./apiUtils";

export const getApiKeysByWorkspace = async (
  req: Request,
  res: Response,
): Promise<void> => {
  try {
    const { workspaceId } = req.params;

    if (!workspaceId || typeof workspaceId !== "string") {
      res.status(400).json({ error: "workspaceId is required" });
      return;
    }

    const result = await pool.query(
      `SELECT key_id, workspace_id, key_name, expire_date, is_active, created_at, updated_at
       FROM ${tables.API_KEYS}
       WHERE workspace_id = $1
       ORDER BY created_at DESC`,
      [workspaceId],
    );

    const apiKeys = result.rows.map(mapApiKeyRow);
    const activeKeys = apiKeys.filter((key) => key.active).length;

    res.status(200).json({
      message: "API keys retrieved successfully",
      count: apiKeys.length,
      totalAPIKeys: apiKeys.length,
      activeKeys: activeKeys,
      data: apiKeys,
    });
  } catch (error) {
    console.error("Error fetching API keys:", error);
    res.status(500).json({ error: "Could not fetch API keys" });
  }
};
