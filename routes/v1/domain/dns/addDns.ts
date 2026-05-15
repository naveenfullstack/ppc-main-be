import { Request, Response } from 'express';
import axios from 'axios';
import { pool } from '../../../../shared/databases/client';
import { tables } from '../../../../shared/databases/tables';

interface AddDnsRecordBody {
    type: string;
    name: string;
    content: string;
    ttl?: number;
    proxied?: boolean;
    priority?: number;
}

export const addDnsRecord = async (req: Request, res: Response) => {
    try {
        const userId = (req as any).userId;
        const { workspaceId, zoneId } = req.params;
        const { type, name, content, ttl = 1, proxied = false, priority }: AddDnsRecordBody = req.body;

        if (!userId) {
            return res.status(401).json({
                success: false,
                error: 'Unauthorized - userId not found',
            });
        }

        if (!type || !name || !content || !zoneId || !workspaceId) {
            return res.status(400).json({
                success: false,
                error: 'Missing required fields',
                required: ['workspaceId', 'zoneId', 'type', 'name', 'content'],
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
            // Build DNS record data
            const dnsRecordData: any = {
                type: type.toUpperCase(),
                name,
                content,
                ttl,
            };

            // Add proxied flag for A, AAAA, CNAME records
            if (['A', 'AAAA', 'CNAME'].includes(type.toUpperCase())) {
                dnsRecordData.proxied = proxied;
            }

            // Add priority for MX and SRV records
            if (priority && ['MX', 'SRV'].includes(type.toUpperCase())) {
                dnsRecordData.priority = priority;
            }

            const cloudflareResponse = await axios.post(
                `${cloudflareBaseUrl}/zones/${zoneId}/dns_records`,
                dnsRecordData,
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
                    error: 'Failed to create DNS record in Cloudflare',
                    details: cloudflareResponse.data,
                });
            }

            return res.status(201).json({
                success: true,
                message: 'DNS record created successfully',
                data: cloudflareResponse.data.result,
                cloudflareResponse: cloudflareResponse.data,
            });
        } catch (cloudflareError: any) {
            console.error('Cloudflare DNS Add Error:', cloudflareError.response?.data || cloudflareError.message);
            return res.status(500).json({
                success: false,
                error: 'Failed to create DNS record in Cloudflare',
                details: cloudflareError.response?.data || cloudflareError.message,
            });
        }
    } catch (error: any) {
        console.error('Add DNS Record Error:', error);
        return res.status(500).json({
            success: false,
            error: 'Internal server error',
            message: error.message,
        });
    }
};