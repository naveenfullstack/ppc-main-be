import { Request, Response } from "express";
import { pool } from "../../../shared/databases/client";

export const getStart = async (req: Request, res: Response) => {
  try {
    const userId = (req as any).userId;

    if (!userId) {
      return res.status(401).json({
        success: false,
        error: "Unauthorized - userId not found",
      });
    }

    const { workspaceId, startingBalance, currency } = req.body;
    let balance = 0;

    if (!workspaceId || typeof workspaceId !== "string") {
      return res.status(400).json({
        success: false,
        error: "workspaceId is required and must be a string",
      });
    }

    if (startingBalance !== undefined && startingBalance !== null) {
      if (isNaN(Number(startingBalance))) {
        return res.status(400).json({
          success: false,
          error: "startingBalance must be a number when provided",
        });
      }
      balance = Number(startingBalance);
    }

    if (!currency || typeof currency !== "string") {
      return res.status(400).json({
        success: false,
        error: "currency is required and must be a string",
      });
    }

    const workspaceResult = await pool.query(
      "SELECT workspace_id, super_admins FROM workspaces WHERE workspace_id = $1",
      [workspaceId],
    );

    if (workspaceResult.rows.length === 0) {
      return res.status(404).json({
        success: false,
        error: "Workspace not found",
        message: "The specified workspaceId does not exist",
      });
    }

    const workspace = workspaceResult.rows[0];
    const superAdmins = workspace.super_admins || [];

    // Only workspace members or super admins should be allowed to update the workspace start values.
    const userWorkspaceResult = await pool.query(
      "SELECT workspaces FROM users WHERE user_id = $1",
      [userId],
    );

    const userWorkspaceIds = userWorkspaceResult.rows.length > 0 ? userWorkspaceResult.rows[0].workspaces || [] : [];
    const hasAccess = userWorkspaceIds.includes(workspaceId) || superAdmins.includes(userId);

    if (!hasAccess) {
      return res.status(403).json({
        success: false,
        error: "Forbidden - You do not have access to this workspace",
      });
    }

    const updateResult = await pool.query(
      `UPDATE workspaces
       SET business_balance = $1,
           business_currency = $2,
           updated_at = NOW()
       WHERE workspace_id = $3
       RETURNING workspace_id, subscription_id, company_name, s3_url, super_admins, business_balance, business_currency, created_at, updated_at`,
      [balance, currency, workspaceId],
    );

    const updatedWorkspace = updateResult.rows[0];

    return res.status(200).json({
      success: true,
      message: "Workspace start values have been saved",
      workspace: {
        workspaceId: updatedWorkspace.workspace_id,
        subscriptionId: updatedWorkspace.subscription_id,
        companyName: updatedWorkspace.company_name,
        s3Url: updatedWorkspace.s3_url,
        superAdmins: updatedWorkspace.super_admins,
        businessBalance: updatedWorkspace.business_balance,
        businessCurrency: updatedWorkspace.business_currency,
        createdAt: updatedWorkspace.created_at,
        updatedAt: updatedWorkspace.updated_at,
      },
    });
  } catch (error) {
    console.error('[Finance API] Error in POST /v1/finance/start:', error);
    return res.status(500).json({
      success: false,
      error: 'Could not save workspace start values',
      message: error instanceof Error ? error.message : 'Unknown error',
    });
  }
};
