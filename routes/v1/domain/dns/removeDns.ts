import { Request, Response } from 'express';
import axios from 'axios';
import { pool } from '../../../../shared/databases/client';
import { tables } from '../../../../shared/databases/tables';

export const removeDnsRecord = async (req: Request, res: Response) => {
    try {
        const userId = (req as any).userId;
        const { workspaceId, zoneId, dnsRecordId } = req.params;

        if (!userId) {
            return res.status(401).json({
                success: false,
                error: 'Unauthorized - userId not found',
            });
        }

        if (!zoneId || !dnsRecordId || !workspaceId) {
            return res.status(400).json({
                success: false,
                error: 'Missing required parameters',
                required: ['workspaceId', 'zoneId', 'dnsRecordId'],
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

        // Verify zone exists in database
        const zoneCheck = await pool.query(
            `SELECT domain_id, zone_id, workspace_id FROM ${tables.DOMAINS} WHERE zone_id = $1 AND workspace_id = $2`,
            [zoneId, workspaceId]
        );

        if (zoneCheck.rows.length === 0) {
            return res.status(404).json({
                success: false,
                error: 'Zone not found',
            });
        }

        const cloudflareToken = process.env.CLOUDFLARE_TOKEN;
        const cloudflareBaseUrl = process.env.CLOUDFLARE_BASE_URL;

        if (!cloudflareToken || !cloudflareBaseUrl) {
            return res.status(500).json({
                success: false,
                error: 'Cloudflare configuration missing',
            });
        }

        try {
            const cloudflareResponse = await axios.delete(
                `${cloudflareBaseUrl}/zones/${zoneId}/dns_records/${dnsRecordId}`,
                {
                    headers: {
                        'Authorization': `Bearer ${cloudflareToken}`,
                        'Content-Type': 'application/json',
                    },
                }
            );

            if (!cloudflareResponse.data.success) {
                return res.status(400).json({
                    success: false,
                    error: 'Failed to delete DNS record from Cloudflare',
                    details: cloudflareResponse.data,
                });
            }

            return res.status(200).json({
                success: true,
                message: 'DNS record deleted successfully',
                data: cloudflareResponse.data.result,
                cloudflareResponse: cloudflareResponse.data,
            });
        } catch (cloudflareError: any) {
            console.error('Cloudflare DNS Remove Error:', cloudflareError.response?.data || cloudflareError.message);
            return res.status(500).json({
                success: false,
                error: 'Failed to delete DNS record from Cloudflare',
                details: cloudflareError.response?.data || cloudflareError.message,
            });
        }
    } catch (error: any) {
        console.error('Remove DNS Record Error:', error);
        return res.status(500).json({
            success: false,
            error: 'Internal server error',
            message: error.message,
        });
    }
};