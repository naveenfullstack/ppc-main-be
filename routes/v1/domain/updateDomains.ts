import { Request, Response } from 'express';
import axios from 'axios';
import { pool } from '../../../shared/databases/client';
import { tables } from '../../../shared/databases/tables';

export const updateDomains = async (req: Request, res: Response) => {
    try {
        const userId = (req as any).userId;
        const { domainId } = req.params;
        const { active, pepcutDomain } = req.body;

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

        // Get domain details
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
        const timestamp = new Date().toISOString();

        // Update Cloudflare zone if active status changed
        if (active !== undefined && active !== domain.active) {
            const cloudflareToken = process.env.CLOUDFLARE_TOKEN;
            const cloudflareBaseUrl = process.env.CLOUDFLARE_BASE_URL;

            if (!cloudflareToken || !cloudflareBaseUrl) {
                return res.status(500).json({
                    success: false,
                    error: 'Cloudflare configuration missing',
                });
            }

            try {
                // Update zone status in Cloudflare
                await axios.patch(
                    `${cloudflareBaseUrl}/zones/${domain.zone_id}`,
                    {
                        paused: !active,
                    },
                    {
                        headers: {
                            'Authorization': `Bearer ${cloudflareToken}`,
                            'Content-Type': 'application/json',
                        },
                    }
                );
            } catch (cloudflareError: any) {
                console.error('Cloudflare Update Error:', cloudflareError.response?.data || cloudflareError.message);
                return res.status(500).json({
                    success: false,
                    error: 'Failed to update zone in Cloudflare',
                    details: cloudflareError.response?.data || cloudflareError.message,
                });
            }
        }

        // Update in PostgreSQL
        const updateQuery = `
            UPDATE ${tables.DOMAINS}
            SET 
                active = COALESCE($1, active),
                pepcut_domain = COALESCE($2, pepcut_domain),
                updated_at = $3
            WHERE domain_id = $4
            RETURNING domain_id, domain_name, zone_id, pepcut_domain, workspace_id, active, created_at, updated_at
        `;

        const result = await pool.query(updateQuery, [
            active !== undefined ? active : null,
            pepcutDomain !== undefined ? pepcutDomain : null,
            timestamp,
            domainId,
        ]);

        const updatedDomain = result.rows[0];

        return res.status(200).json({
            success: true,
            message: 'Domain updated successfully',
            data: {
                domainId: updatedDomain.domain_id,
                domainName: updatedDomain.domain_name,
                zoneId: updatedDomain.zone_id,
                pepcutDomain: updatedDomain.pepcut_domain,
                workspaceId: updatedDomain.workspace_id,
                active: updatedDomain.active,
                createdAt: updatedDomain.created_at,
                updatedAt: updatedDomain.updated_at,
            },
        });
    } catch (error: any) {
        console.error('Update Domain Error:', error);
        return res.status(500).json({
            success: false,
            error: 'Internal server error',
            message: error.message,
        });
    }
};
