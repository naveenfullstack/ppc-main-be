import { Request, Response } from 'express';
import { pool } from '../../../../databases/client';

export const deleteWorkspace = async (req: Request, res: Response) => {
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
            'SELECT workspace_id, super_admins FROM workspaces WHERE workspace_id = $1',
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
                error: 'Forbidden - You do not have permission to delete this workspace',
            });
        }

        const client = await pool.connect();
        try {
            await client.query('BEGIN');

            const subscriptionCheck = await client.query(
                'SELECT subscription_id FROM workspaces WHERE workspace_id = $1',
                [workspaceId]
            );

            const subscriptionId = subscriptionCheck.rows[0]?.subscription_id;

            await client.query(
                'DELETE FROM workspaces WHERE workspace_id = $1',
                [workspaceId]
            );
            console.log(`Successfully deleted workspace ${workspaceId}`);

            if (subscriptionId) {
                await client.query(
                    'DELETE FROM billing WHERE billing_id = $1',
                    [subscriptionId]
                );
                console.log(`Successfully deleted billing ${subscriptionId} for workspace ${workspaceId}`);
            }

            const usersWithWorkspace = await client.query(
                'SELECT user_id FROM users WHERE $1 = ANY(workspaces)',
                [workspaceId]
            );

            for (const user of usersWithWorkspace.rows) {
                await client.query(
                    `UPDATE users 
           SET workspaces = array_remove(workspaces, $1),
               updated_at = NOW()
           WHERE user_id = $2`,
                    [workspaceId, user.user_id]
                );
                console.log(`Removed workspace ${workspaceId} from user ${user.userId}`);
            }

            await client.query('COMMIT');

            return res.status(200).json({
                success: true,
                message: 'Workspace deleted successfully',
                workspaceId,
            });
        } catch (transactionError) {
            await client.query('ROLLBACK');
            throw transactionError;
        } finally {
            client.release();
        }
    } catch (error) {
        console.error('[Workspace API] Error in DELETE /v1/workspaces/:workspaceId:', error);
        res.status(500).json({
            success: false,
            error: 'Could not delete workspace',
            message: error instanceof Error ? error.message : 'Unknown error',
        });
    }
};
