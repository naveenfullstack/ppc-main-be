import { Request, Response } from "express";
import { pool } from "../../../../shared/databases/client";
import { v4 as uuidv4 } from "uuid";

export const createCategory = async (req: Request, res: Response) => {
  try {
    const userId = (req as any).userId;

    if (!userId) {
      return res.status(401).json({
        success: false,
        error: "Unauthorized - userId not found",
      });
    }

    const { workspaceId, name, isIncome } = req.body;

    if (!workspaceId || typeof workspaceId !== "string") {
      return res.status(400).json({
        success: false,
        error: "workspaceId is required and must be a string",
      });
    }

    if (!name || typeof name !== "string") {
      return res.status(400).json({
        success: false,
        error: "name is required and must be a string",
      });
    }

    if (typeof isIncome !== "boolean") {
      return res.status(400).json({
        success: false,
        error: "isIncome is required and must be a boolean",
      });
    }

    const categoryId = uuidv4();
    const now = new Date();

    const insertQuery = `
      INSERT INTO categories (
        category_id, name, is_income, workspace_id, created_at, updated_at
      ) VALUES ($1, $2, $3, $4, $5, $6)
      RETURNING *
    `;

    const values = [categoryId, name, isIncome, workspaceId, now, now];

    const result = await pool.query(insertQuery, values);

    return res.status(201).json({ success: true, data: result.rows[0] });
  } catch (error) {
    console.error("Error creating category:", error);
    res.status(500).json({
      success: false,
      error: "Internal Server Error",
      message: "An error occurred while creating the category",
    });
  }
};
