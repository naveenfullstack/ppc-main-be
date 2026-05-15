import { Request, Response } from 'express';
import axios from 'axios';
import { pool } from '../../../../shared/databases/client';
import { tables } from '../../../../shared/databases/tables';

export const getDnsRecords = async (req: Request, res: Response) => {
    try {
        const userId = (req as any).userId;
        const { workspaceId, zoneId } = req.params;
        const { type, name, page = 1, per_page = 100 } = req.query;

        if (!userId) {
            return res.status(401).json({
                success: false,
                error: 'Unauthorized - userId not found',
            });
        }

        if (!workspaceId || !zoneId) {
            return res.status(400).json({
                success: false,
                error: 'Missing required parameter',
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

        // Verify zone exists in database
        const zoneCheck = await pool.query(
            `SELECT domain_id, zone_id, workspace_id FROM ${tables.DOMAINS} WHERE zone_id = $1`,
            [zoneId]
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
            // Build query parameters
            const queryParams = new URLSearchParams({
                page: page.toString(),
                per_page: per_page.toString(),
            });

            if (type) queryParams.append('type', type.toString());
            if (name) queryParams.append('name', name.toString());

            const cloudflareResponse = await axios.get(
                `${cloudflareBaseUrl}/zones/${zoneId}/dns_records?${queryParams.toString()}`,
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
                    error: 'Failed to fetch DNS records from Cloudflare',
                    details: cloudflareResponse.data,
                });
            }

            return res.status(200).json({
                success: true,
                message: 'DNS records retrieved successfully',
                zoneId: zoneId,
                result: cloudflareResponse.data.result,
                result_info: cloudflareResponse.data.result_info,
            });
        } catch (cloudflareError: any) {
            console.error('Cloudflare DNS Get Error:', cloudflareError.response?.data || cloudflareError.message);
            return res.status(500).json({
                success: false,
                error: 'Failed to fetch DNS records from Cloudflare',
                details: cloudflareError.response?.data || cloudflareError.message,
            });
        }
    } catch (error: any) {
        console.error('Get DNS Records Error:', error);
        return res.status(500).json({
            success: false,
            error: 'Internal server error',
            message: error.message,
        });
    }
};