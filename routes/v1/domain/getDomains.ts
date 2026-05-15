import { Request, Response } from 'express';
import axios from 'axios';
import { pool } from '../../../shared/databases/client';
import { tables } from '../../../shared/databases/tables';

export const getDomains = async (req: Request, res: Response) => {
    try {
        const userId = (req as any).userId;
        const { workspaceId } = req.body;

        if (!userId) {
            return res.status(401).json({
                success: false,
                error: 'Unauthorized - userId not found',
            });
        }

        if (!workspaceId) {
            return res.status(400).json({
                success: false,
                error: 'Missing required field',
                required: ['workspaceId'],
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

        // Get domains for workspace
        const query = `
            SELECT domain_id, domain_name, zone_id, pepcut_domain, workspace_id, active, created_at, updated_at
            FROM ${tables.DOMAINS}
            WHERE workspace_id = $1
            ORDER BY created_at DESC
        `;

        const result = await pool.query(query, [workspaceId]);

        // Fetch Cloudflare data for each domain
        const cloudflareToken = process.env.CLOUDFLARE_TOKEN;
        const cloudflareBaseUrl = process.env.CLOUDFLARE_BASE_URL;

        const domains = await Promise.all(
            result.rows.map(async (domain: any) => {
                let cloudflareData = null;
                let isActive = domain.active;

                try {
                    if (cloudflareToken && cloudflareBaseUrl) {
                        const response = await axios.get(
                            `${cloudflareBaseUrl}/zones/${domain.zone_id}`,
                            {
                                headers: {
                                    'Authorization': `Bearer ${cloudflareToken}`,
                                    'Content-Type': 'application/json',
                                },
                            }
                        );
                        cloudflareData = response.data;

                        // Auto-sync active status: if Cloudflare shows active but DB shows false, update DB
                        if (cloudflareData.result.status === 'active' && !domain.active) {
                            const updateQuery = `
                                UPDATE ${tables.DOMAINS}
                                SET active = true, updated_at = $1
                                WHERE domain_id = $2
                            `;
                            await pool.query(updateQuery, [new Date().toISOString(), domain.domain_id]);
                            isActive = true;
                        }
                    }
                } catch (error: any) {
                    console.error(`Failed to fetch Cloudflare data for zone ${domain.zone_id}:`, error.message);
                }

                return {
                    domainId: domain.domain_id,
                    domainName: domain.domain_name,
                    zoneId: domain.zone_id,
                    pepcutDomain: domain.pepcut_domain,
                    workspaceId: domain.workspace_id,
                    active: isActive,
                    createdAt: domain.created_at,
                    updatedAt: domain.updated_at,
                    cloudflareResponse: cloudflareData,
                };
            })
        );

        return res.status(200).json({
            success: true,
            message: 'Domains retrieved successfully',
            workspaceId: workspaceId,
            count: domains.length,
            domains: domains,
        });
    } catch (error: any) {
        console.error('Get Domains Error:', error);
        return res.status(500).json({
            success: false,
            error: 'Internal server error',
            message: error.message,
        });
    }
};

export const getDomainById = async (req: Request, res: Response) => {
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

        // Get domain by ID
        const query = `
            SELECT domain_id, domain_name, zone_id, pepcut_domain, workspace_id, active, created_at, updated_at
            FROM ${tables.DOMAINS}
            WHERE domain_id = $1
        `;

        const result = await pool.query(query, [domainId]);

        if (result.rows.length === 0) {
            return res.status(404).json({
                success: false,
                error: 'Domain not found',
            });
        }

        const domain = result.rows[0];
        let isActive = domain.active;

        // Get Cloudflare data for status sync
        const cloudflareToken = process.env.CLOUDFLARE_TOKEN;
        const cloudflareBaseUrl = process.env.CLOUDFLARE_BASE_URL;
        let cloudflareData = null;

        try {
            if (cloudflareToken && cloudflareBaseUrl) {
                const response = await axios.get(
                    `${cloudflareBaseUrl}/zones/${domain.zone_id}`,
                    {
                        headers: {
                            'Authorization': `Bearer ${cloudflareToken}`,
                            'Content-Type': 'application/json',
                        },
                    }
                );
                cloudflareData = response.data;

                // Auto-sync active status: if Cloudflare shows active but DB shows false, update DB
                if (cloudflareData.result.status === 'active' && !domain.active) {
                    const updateQuery = `
                        UPDATE ${tables.DOMAINS}
                        SET active = true, updated_at = $1
                        WHERE domain_id = $2
                    `;
                    await pool.query(updateQuery, [new Date().toISOString(), domain.domain_id]);
                    isActive = true;
                }
            }
        } catch (error: any) {
            console.error(`Failed to fetch Cloudflare data for zone ${domain.zone_id}:`, error.message);
        }

        return res.status(200).json({
            success: true,
            message: 'Domain retrieved successfully',
            data: {
                domainId: domain.domain_id,
                domainName: domain.domain_name,
                zoneId: domain.zone_id,
                pepcutDomain: domain.pepcut_domain,
                workspaceId: domain.workspace_id,
                active: isActive,
                createdAt: domain.created_at,
                updatedAt: domain.updated_at,
            },
        });
    } catch (error: any) {
        console.error('Get Domain By ID Error:', error);
        return res.status(500).json({
            success: false,
            error: 'Internal server error',
            message: error.message,
        });
    }
};
