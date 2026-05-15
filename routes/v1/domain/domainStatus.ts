import { Request, Response } from 'express';
import axios from 'axios';
import { pool } from '../../../shared/databases/client';
import { tables } from '../../../shared/databases/tables';

interface CloudflareZoneResponse {
    success: boolean;
    result: {
        id: string;
        name: string;
        status: string;
        paused: boolean;
        created_on: string;
        nameservers: string[];
    };
}

export const domainStatus = async (req: Request, res: Response) => {
    try {
        const userId = (req as any).userId;
        const { domainId } = req.params;

        if (!userId) {
            return res.status(401).json({
                success: false,
                error: 'Unauthorized - userId not found',
            });
        }

        if (!domainId) {
            return res.status(400).json({
                success: false,
                error: 'Missing required parameter',
                required: ['domainId'],
            });
        }

        // Get domain details from DB
        const domainQuery = `
            SELECT domain_id, domain_name, zone_id, workspace_id, active, pepcut_domain, created_at, updated_at
            FROM ${tables.DOMAINS}
            WHERE domain_id = $1
        `;

        const domainResult = await pool.query(domainQuery, [domainId]);

        if (domainResult.rows.length === 0) {
            return res.status(404).json({
                success: false,
                error: 'Domain not found',
            });
        }

        const domain = domainResult.rows[0];

        // Get zone status from Cloudflare
        const cloudflareToken = process.env.CLOUDFLARE_TOKEN;
        const cloudflareBaseUrl = process.env.CLOUDFLARE_BASE_URL;

        if (!cloudflareToken || !cloudflareBaseUrl) {
            return res.status(500).json({
                success: false,
                error: 'Cloudflare configuration missing',
            });
        }

        try {
            const cloudflareResponse = await axios.get<CloudflareZoneResponse>(
                `${cloudflareBaseUrl}/zones/${domain.zone_id}`,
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
                    error: 'Failed to fetch zone status from Cloudflare',
                    details: cloudflareResponse.data,
                });
            }

            const cloudflareData = cloudflareResponse.data.result;
            let isActive = domain.active;

            // Auto-sync active status: if Cloudflare shows active but DB shows false, update DB
            if (cloudflareData.status === 'active' && !domain.active) {
                const updateQuery = `
                    UPDATE ${tables.DOMAINS}
                    SET active = true, updated_at = $1
                    WHERE domain_id = $2
                `;
                await pool.query(updateQuery, [new Date().toISOString(), domain.domain_id]);
                isActive = true;
            }

            return res.status(200).json({
                success: true,
                message: 'Domain status retrieved successfully',
                workspaceId: domain.workspace_id,
                domainId: domain.domain_id,
                domainName: domain.domain_name,
                zoneId: domain.zone_id,
                pepcutDomain: domain.pepcut_domain,
                active: isActive,
                createdAt: domain.created_at,
                updatedAt: domain.updated_at,
                cloudflareResponse: cloudflareResponse.data,
            });
        } catch (cloudflareError: any) {
            console.error('Cloudflare Status Error:', cloudflareError.response?.data || cloudflareError.message);
            return res.status(500).json({
                success: false,
                error: 'Failed to fetch zone status from Cloudflare',
                details: cloudflareError.response?.data || cloudflareError.message,
            });
        }
    } catch (error: any) {
        console.error('Domain Status Error:', error);
        return res.status(500).json({
            success: false,
            error: 'Internal server error',
            message: error.message,
        });
    }
};
