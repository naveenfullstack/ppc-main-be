import { Request, Response } from 'express';
import { pool } from '../../../shared/databases/client';

export const getBillingByWorkspaceId = async (req: Request, res: Response) => {
  try {
    const userId = (req as any).userId;
    const { billingId } = req.params;

    if (!userId) {
      return res.status(401).json({
        success: false,
        error: 'Unauthorized - userId not found',
      });
    }

    if (!billingId) {
      return res.status(400).json({
        success: false,
        error: 'Billing ID is required',
      });
    }

    // Get billing details
    const billingResult = await pool.query(
      `SELECT billing_id, workspace_id, account_credits, available_credits, month_to_date_cost,
              created_at, updated_at, last_credit_admin, last_credit_update, subscription_id, plan_id
       FROM billing
       WHERE billing_id = $1`,
      [billingId]
    );

    if (billingResult.rows.length === 0) {
      return res.status(404).json({
        success: false,
        error: 'Billing information not found',
      });
    }

    const billing = billingResult.rows[0];
    const workspaceId = billing.workspace_id;

    // Check if user has access to workspace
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

    // Check user access - must be super admin
    if (!superAdmins.includes(userId)) {
      return res.status(403).json({
        success: false,
        error: 'Forbidden - You do not have permission to view this billing information',
      });
    }

    return res.status(200).json({
      success: true,
      billing: {
        billingId: billing.billing_id,
        workspaceId: billing.workspace_id,
        accountCredits: billing.account_credits,
        availableCredits: billing.available_credits,
        monthToDateCost: billing.month_to_date_cost,
        createdAt: billing.created_at,
        updatedAt: billing.updated_at,
        lastCreditAdmin: billing.last_credit_admin,
        lastCreditUpdate: billing.last_credit_update,
        subscriptionId: billing.subscription_id,
        planId: billing.plan_id,
      },
    });
  } catch (error) {
    console.error('[Workspace API] Error in GET /v1/workspaces/billing/:billingId:', error);
    res.status(500).json({
      success: false,
      error: 'Could not retrieve billing information',
      message: error instanceof Error ? error.message : 'Unknown error',
    });
  }
};
