import { Request, Response } from 'express';
import { pool } from '../../../shared/databases/client';

export const getAllWorkspaces = async (req: Request, res: Response) => {
    try {
        const userId = (req as any).userId;

        if (!userId) {
            return res.status(401).json({
                success: false,
                error: 'Unauthorized - userId not found',
            });
        }

        const workspacesResult = await pool.query(
            `SELECT w.workspace_id, w.subscription_id, w.company_name, w.s3_url, w.super_admins, w.business_balance, w.business_currency, w.created_at, w.updated_at,
              b.billing_id, b.account_credits, b.available_credits, b.month_to_date_cost, b.last_credit_admin, b.last_credit_update
       FROM workspaces w
       LEFT JOIN billing b ON w.subscription_id = b.billing_id
       WHERE $1 = ANY(w.super_admins)
       ORDER BY w.created_at DESC`,
            [userId]
        );

        const workspaces = await Promise.all(workspacesResult.rows.map(async (workspace: any) => {
            // Fetch super admin details
            let superAdminDetails: any[] = [];
            if (workspace.super_admins && workspace.super_admins.length > 0) {
                const adminsResult = await pool.query(
                    `SELECT user_id, first_name, last_name, email, profile_image, s3_url, created_at 
                     FROM users 
                     WHERE user_id = ANY($1)`,
                    [workspace.super_admins]
                );
                
                superAdminDetails = adminsResult.rows.map((admin: any) => ({
                    firstName: admin.first_name,
                    lastName: admin.last_name,
                    email: admin.email,
                    profileImage: admin.profile_image,
                    s3Url: admin.s3_url,
                    createdAt: admin.created_at,
                }));
            }

            return {
                workspaceId: workspace.workspace_id,
                subscriptionId: workspace.subscription_id,
                companyName: workspace.company_name,
                s3Url: workspace.s3_url,
                superAdmins: superAdminDetails,
                businessBalance: workspace.business_balance,
                businessCurrency: workspace.business_currency,
                createdAt: workspace.created_at,
                updatedAt: workspace.updated_at,
            };
        }));

        return res.status(200).json({
            success: true,
            message: 'Workspaces retrieved successfully',
            workspaces,
            count: workspaces.length,
        });
    } catch (error) {
        console.error('[Workspace API] Error in GET /v1/workspaces:', error);
        res.status(500).json({
            success: false,
            error: 'Could not retrieve workspaces',
            message: error instanceof Error ? error.message : 'Unknown error',
        });
    }
};

export const getWorkspaceById = async (req: Request, res: Response) => {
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

        const workspaceResult = await pool.query(
            `SELECT w.workspace_id, w.subscription_id, w.company_name, w.s3_url, w.super_admins, w.business_balance, w.business_currency, w.created_at, w.updated_at,
              b.billing_id, b.account_credits, b.available_credits, b.month_to_date_cost, b.last_credit_admin, b.last_credit_update
       FROM workspaces w
       LEFT JOIN billing b ON w.subscription_id = b.billing_id
       WHERE w.workspace_id = $1`,
            [workspaceId]
        );

        if (workspaceResult.rows.length === 0) {
            return res.status(404).json({
                success: false,
                error: 'Workspace not found',
            });
        }

        const workspace = workspaceResult.rows[0];
        const userResult = await pool.query(
            'SELECT workspaces FROM users WHERE user_id = $1',
            [userId]
        );

        if (userResult.rows.length === 0) {
            return res.status(404).json({
                success: false,
                error: 'User not found',
            });
        }

        const userWorkspaceIds = userResult.rows[0].workspaces || [];
        const hasAccess = userWorkspaceIds.includes(workspaceId) || (workspace.super_admins || []).includes(userId);

        if (!hasAccess) {
            return res.status(403).json({
                success: false,
                error: 'Forbidden - You do not have access to this workspace',
            });
        }

        // Fetch super admin details
        let superAdminDetails: any[] = [];
        if (workspace.super_admins && workspace.super_admins.length > 0) {
            const adminsResult = await pool.query(
                `SELECT user_id, first_name, last_name, email, profile_image, s3_url, created_at 
                 FROM users 
                 WHERE user_id = ANY($1)`,
                [workspace.super_admins]
            );
            
            superAdminDetails = adminsResult.rows.map((admin: any) => ({
                userId: admin.user_id,
                firstName: admin.first_name,
                lastName: admin.last_name,
                email: admin.email,
                profileImage: admin.profile_image,
                s3Url: admin.s3_url,
                createdAt: admin.created_at,
            }));
        }

        return res.status(200).json({
            success: true,
            message: 'Workspace retrieved successfully',
            workspace: {
                workspaceId: workspace.workspace_id,
                subscriptionId: workspace.subscription_id,
                companyName: workspace.company_name,
                s3Url: workspace.s3_url,
                superAdmins: superAdminDetails,
                businessBalance: workspace.business_balance,
                businessCurrency: workspace.business_currency,
                createdAt: workspace.created_at,
                updatedAt: workspace.updated_at,
                billing: workspace.billing_id ? {
                    billingId: workspace.billing_id,
                    accountCredits: workspace.account_credits,
                    availableCredits: workspace.available_credits,
                    monthToDateCost: workspace.month_to_date_cost,
                    lastCreditAdmin: workspace.last_credit_admin,
                    lastCreditUpdate: workspace.last_credit_update,
                } : null,
            },
        });
    } catch (error) {
        console.error('[Workspace API] Error in GET /v1/workspaces/:workspaceId:', error);
        res.status(500).json({
            success: false,
            error: 'Could not retrieve workspace',
            message: error instanceof Error ? error.message : 'Unknown error',
        });
    }
};
