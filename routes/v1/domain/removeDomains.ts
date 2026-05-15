import { Request, Response } from 'express';
import axios from 'axios';
import { pool } from '../../../shared/databases/client';
import { tables } from '../../../shared/databases/tables';

export const removeDomains = async (req: Request, res: Response) => {
    try {
        const userId = (req as any).userId;
        const { workspaceId, zoneId } = req.params;

        if (!userId) {
            return res.status(401).json({
                success: false,
                error: 'Unauthorized - userId not found',
            });
        }

        if (!workspaceId || !zoneId) {
            return res.status(400).json({
                success: false,
                error: 'Missing required parameters',
                required: ['workspaceId', 'zoneId'],
            });
        }

        // Validate workspace exists
        const workspaceCheck = await pool.query(
            `SELECT workspace_id FROM ${tables.WORKSPACE} WHERE workspace_id = $1`,
            [workspaceId]
        );

        if (workspaceCheck.rows.length === 0) {
            return res.status(404).json({
                success: false,
                error: 'Workspace not found',
            });
        }

        // Get domain details
        const domainQuery = `
            SELECT domain_id, domain_name, zone_id, workspace_id, active, pepcut_domain, created_at, updated_at
            FROM ${tables.DOMAINS}
            WHERE zone_id = $1 AND workspace_id = $2
        `;

        const domainResult = await pool.query(domainQuery, [zoneId, workspaceId]);

        if (domainResult.rows.length === 0) {
            return res.status(404).json({
                success: false,
                error: 'Domain not found',
            });
        }

        const domain = domainResult.rows[0];

        // Delete zone from Cloudflare first
        const cloudflareToken = process.env.CLOUDFLARE_TOKEN;
        const cloudflareBaseUrl = process.env.CLOUDFLARE_BASE_URL;

        if (!cloudflareToken || !cloudflareBaseUrl) {
            return res.status(500).json({
                success: false,
                error: 'Cloudflare configuration missing',
            });
        }

        try {
            await axios.delete(
                `${cloudflareBaseUrl}/zones/${zoneId}`,
                {
                    headers: {
                        'Authorization': `Bearer ${cloudflareToken}`,
                        'Content-Type': 'application/json',
                    },
                }
            );
        } catch (cloudflareError: any) {
            console.error('Cloudflare Delete Error:', cloudflareError.response?.data || cloudflareError.message);
            return res.status(500).json({
                success: false,
                error: 'Failed to delete zone from Cloudflare',
                details: cloudflareError.response?.data || cloudflareError.message,
            });
        }

        // Delete from PostgreSQL only if Cloudflare deletion succeeded
        const deleteQuery = `
            DELETE FROM ${tables.DOMAINS}
            WHERE zone_id = $1 AND workspace_id = $2
            RETURNING domain_id, domain_name, zone_id, pepcut_domain, workspace_id, active, created_at, updated_at
        `;

        const result = await pool.query(deleteQuery, [zoneId, workspaceId]);

        if (result.rows.length === 0) {
            return res.status(404).json({
                success: false,
                error: 'Domain not found in database',
            });
        }

        const deletedDomain = result.rows[0];

        return res.status(200).json({
            success: true,
            message: 'Domain removed successfully',
            data: {
                domainId: deletedDomain.domain_id,
                domainName: deletedDomain.domain_name,
                zoneId: deletedDomain.zone_id,
                pepcutDomain: deletedDomain.pepcut_domain,
                workspaceId: deletedDomain.workspace_id,
                active: deletedDomain.active,
                createdAt: deletedDomain.created_at,
                updatedAt: deletedDomain.updated_at,
            },
        });
    } catch (error: any) {
        console.error('Remove Domain Error:', error);
        return res.status(500).json({
            success: false,
            error: 'Internal server error',
            message: error.message,
        });
    }
};
