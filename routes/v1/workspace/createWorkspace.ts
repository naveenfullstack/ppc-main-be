import { Request, Response } from 'express';
import { v4 as uuidv4 } from 'uuid';
import { pool } from '../../../shared/databases/client';

export const createWorkspace = async (req: Request, res: Response) => {
    try {
        const userId = (req as any).userId;

        if (!userId) {
            return res.status(401).json({
                success: false,
                error: 'Unauthorized - userId not found',
            });
        }

        const { companyName, s3Url, billingID, planID } = req.body;

        if (!companyName) {
            return res.status(400).json({
                success: false,
                error: 'Missing required field',
                required: ['companyName'],
            });
        }

        // Validate user exists
        const userCheck = await pool.query(
            'SELECT user_id FROM users WHERE user_id = $1',
            [userId]
        );

        if (userCheck.rows.length === 0) {
            return res.status(401).json({
                success: false,
                error: 'User not found',
            });
        }

        const workspaceId = uuidv4();
        const billingId = uuidv4();
        const timestamp = new Date().toISOString();

        const client = await pool.connect();
        try {
            await client.query('BEGIN');

            // Step 1: Create workspace with userId as superAdmin
            const workspace = {
                workspaceId,
                subscriptionId: billingId,
                s3Url: s3Url || null,
                companyName: companyName,
                createdAt: timestamp,
                updatedAt: timestamp,
                superAdmins: [userId],
            };

            const createWorkspaceQuery = `
        INSERT INTO workspaces (workspace_id, subscription_id, s3_url, company_name, created_at, updated_at, super_admins)
        VALUES ($1, $2, $3, $4, $5, $6, $7)
        RETURNING *
      `;

            await client.query(createWorkspaceQuery, [
                workspace.workspaceId,
                workspace.subscriptionId,
                workspace.s3Url,
                workspace.companyName,
                workspace.createdAt,
                workspace.updatedAt,
                workspace.superAdmins,
            ]);

            console.log(`Successfully created workspace ${workspaceId}`);

            // Step 2: Create billing record
            const billing = {
                billingId,
                workspaceId,
                accountCredits: 0,
                availableCredits: 5,
                monthToDateCost: 0,
                createdAt: timestamp,
                updatedAt: timestamp,
                lastCreditAdmin: userId,
                lastCreditUpdate: timestamp,
                subscriptionId: billingID || null,
                planId: planID || null,
            };

            const createBillingQuery = `
        INSERT INTO billing (billing_id, workspace_id, account_credits, available_credits, month_to_date_cost, created_at, updated_at, last_credit_admin, last_credit_update, subscription_id, plan_id)
        VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11)
        RETURNING *
      `;

            await client.query(createBillingQuery, [
                billing.billingId,
                billing.workspaceId,
                billing.accountCredits,
                billing.availableCredits,
                billing.monthToDateCost,
                billing.createdAt,
                billing.updatedAt,
                billing.lastCreditAdmin,
                billing.lastCreditUpdate,
                billing.subscriptionId,
                billing.planId,
            ]);

            console.log(`Successfully created billing ${billingId} for workspace ${workspaceId}`);

            // Step 3: Add workspace to user's workspaces array
            const updateUserQuery = `
        UPDATE users 
        SET workspaces = array_append(COALESCE(workspaces, ARRAY[]::TEXT[]), $1),
            updated_at = $2
        WHERE user_id = $3
        RETURNING workspaces
      `;

            await client.query(updateUserQuery, [workspaceId, timestamp, userId]);
            console.log(`Successfully added workspace ${workspaceId} to user ${userId}`);

            await client.query('COMMIT');

            return res.status(201).json({
                success: true,
                message: 'Workspace created successfully',
                workspace: {
                    workspaceId: workspace.workspaceId,
                    subscriptionId: workspace.subscriptionId,
                    companyName: workspace.companyName,
                    s3Url: workspace.s3Url,
                    superAdmins: workspace.superAdmins,
                    businessBalance: null,
                    businessCurrency: null,
                    createdAt: workspace.createdAt,
                    updatedAt: workspace.updatedAt,
                },
                billing,
            });
        } catch (transactionError) {
            await client.query('ROLLBACK');
            throw transactionError;
        } finally {
            client.release();
        }
    } catch (error) {
        console.error('[Workspace API] Error in POST /v1/workspaces:', error);
        res.status(500).json({
            success: false,
            error: 'Could not create workspace',
            message: error instanceof Error ? error.message : 'Unknown error',
        });
    }
};
