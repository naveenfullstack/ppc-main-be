import { Request, Response } from 'express';
import { pool } from '../../../../databases/client';

export const updateWorkspace = async (req: Request, res: Response) => {
  try {
    const userId = (req as any).userId;
    const { workspaceId } = req.params;

    if (!userId) {
      return res.status(401).json({
        success: false,
        error: 'Unauthorized - userId not found',
      });
    }

    if (!workspaceId) {
      return res.status(400).json({
        success: false,
        error: 'Workspace ID is required',
      });
    }

    const workspaceCheck = await pool.query(
      'SELECT super_admins FROM workspaces WHERE workspace_id = $1',
      [workspaceId]
    );

    if (workspaceCheck.rows.length === 0) {
      return res.status(404).json({
        success: false,
        error: 'Workspace not found',
      });
    }

    const workspace = workspaceCheck.rows[0];
    const superAdmins = workspace.super_admins || [];

    if (!superAdmins.includes(userId)) {
      return res.status(403).json({
        success: false,
        error: 'Forbidden - You do not have permission to update this workspace',
      });
    }

    const updateData = req.body;
    const updateExpressions: string[] = [];
    const queryParams: any[] = [];
    let paramIndex = 1;

    const allowedFields = ['company_name', 's3_url', 'super_admins'];

    for (const [key, value] of Object.entries(updateData)) {
      if (allowedFields.includes(key) && value !== undefined) {
        const dbKey = key === 'company_name' ? 'company_name' : key === 's3_url' ? 's3_url' : 'super_admins';
        if (key === 'super_admins' && Array.isArray(value)) {
          updateExpressions.push(`${dbKey} = $${paramIndex}`);
          queryParams.push(value);
        } else if (key !== 'super_admins') {
          updateExpressions.push(`${dbKey} = $${paramIndex}`);
          queryParams.push(value);
        }
        paramIndex++;
      }
    }

    if (updateExpressions.length === 0) {
      return res.status(400).json({
        success: false,
        error: 'No valid fields to update',
      });
    }

    updateExpressions.push(`updated_at = NOW()`);

    const updateQuery = `
      UPDATE workspaces 
      SET ${updateExpressions.join(', ')}
      WHERE workspace_id = $${paramIndex}
      RETURNING *
    `;

    queryParams.push(workspaceId);

    const result = await pool.query(updateQuery, queryParams);

    return res.status(200).json({
      success: true,
      message: 'Workspace updated successfully',
      workspace: {
        workspaceId: result.rows[0].workspace_id,
        subscriptionId: result.rows[0].subscription_id,
        companyName: result.rows[0].company_name,
        s3Url: result.rows[0].s3_url,
        superAdmins: result.rows[0].super_admins,
        createdAt: result.rows[0].created_at,
        updatedAt: result.rows[0].updated_at,
      },
    });
  } catch (error) {
    console.error('[Workspace API] Error in PUT /v1/workspaces/:workspaceId:', error);
    res.status(500).json({
      success: false,
      error: 'Could not update workspace',
      message: error instanceof Error ? error.message : 'Unknown error',
    });
  }
};
