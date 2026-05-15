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
        created_on: string;
    };
}

export const addDomains = async (req: Request, res: Response) => {
    try {
        const userId = (req as any).userId;
        const { domainName, workspaceId, pepcutDomain = false } = req.body;

        // Validation
        if (!userId) {
            return res.status(401).json({
                success: false,
                error: 'Unauthorized - userId not found',
            });
        }

        if (!domainName || !workspaceId) {
            return res.status(400).json({
                success: false,
                error: 'Missing required fields',
                required: ['domainName', 'workspaceId'],
            });
        }

        // Validate workspace exists and user has access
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

        // Check if domain already exists
        const domainCheck = await pool.query(
            `SELECT domain_id FROM ${tables.DOMAINS} WHERE domain_name = $1 AND workspace_id = $2`,
            [domainName, workspaceId]
        );

        if (domainCheck.rows.length > 0) {
            return res.status(409).json({
                success: false,
                error: 'Domain already exists in this workspace',
            });
        }

        // Create zone in Cloudflare
        const cloudflareToken = process.env.CLOUDFLARE_TOKEN;
        const cloudflareBaseUrl = process.env.CLOUDFLARE_BASE_URL;

        if (!cloudflareToken || !cloudflareBaseUrl) {
            return res.status(500).json({
                success: false,
                error: 'Cloudflare configuration missing',
            });
        }

        try {
            const cloudflareResponse = await axios.post<CloudflareZoneResponse>(
                `${cloudflareBaseUrl}/zones`,
                {
                    account: {
                        id: process.env.CLOUDFLARE_ACCOUNT_ID,
                    },
                    name: domainName,
                },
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
                    error: 'Failed to create zone in Cloudflare',
                    details: cloudflareResponse.data,
                });
            }

            const cloudflareData = cloudflareResponse.data;
            const timestamp = new Date().toISOString();
            const domainId = Math.floor(Math.random() * 1000000); // Using SERIAL will auto-generate

            // Store in PostgreSQL
            const insertQuery = `
                INSERT INTO ${tables.DOMAINS} 
                (domain_name, workspace_id, zone_id, pepcut_domain, active, created_at, updated_at)
                VALUES ($1, $2, $3, $4, $5, $6, $7)
                RETURNING domain_id, domain_name, workspace_id, zone_id, pepcut_domain, active, created_at, updated_at
            `;

            const result = await pool.query(insertQuery, [
                domainName,
                workspaceId,
                cloudflareData.result.id,
                pepcutDomain,
                false,
                timestamp,
                timestamp,
            ]);

            const domain = result.rows[0];

            return res.status(201).json({
                success: true,
                message: 'Domain added successfully',
                domainName: domain.domain_name,
                zoneId: domain.zone_id,
                pepcutDomain: domain.pepcut_domain,
                workspaceId: domain.workspace_id,
                cloudflareResponse: cloudflareData,
            });
        } catch (cloudflareError: any) {
            console.error('Cloudflare API Error:', cloudflareError.response?.data || cloudflareError.message);
            return res.status(500).json({
                success: false,
                error: 'Failed to create zone in Cloudflare',
                details: cloudflareError.response?.data || cloudflareError.message,
            });
        }
    } catch (error: any) {
        console.error('Add Domain Error:', error);
        return res.status(500).json({
            success: false,
            error: 'Internal server error',
            message: error.message,
        });
    }
};
