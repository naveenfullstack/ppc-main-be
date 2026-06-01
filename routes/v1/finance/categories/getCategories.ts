import { Request, Response } from "express";
import { pool } from "../../../../shared/databases/client";

export const getCategories = async (req: Request, res: Response) => {
  try {
    const userId = (req as any).userId;

    if (!userId) {
      return res.status(401).json({ success: false, error: "Unauthorized" });
    }

    // Accept workspaceId via query or body (query preferred for GET)
    const workspaceId = (req.query.workspaceId as string) || req.body.workspaceId;

    if (!workspaceId || typeof workspaceId !== "string") {
      return res.status(400).json({ success: false, error: "workspaceId is required and must be a string" });
    }

    const query = `SELECT * FROM categories WHERE workspace_id = $1 ORDER BY created_at ASC`;
    const result = await pool.query(query, [workspaceId]);

    return res.status(200).json({ success: true, data: result.rows });
  } catch (error) {
    console.error("Error fetching categories:", error);
    return res.status(500).json({ success: false, error: "Internal Server Error" });
  }
};

export default getCategories;
