import { Request, Response } from 'express';
import { v4 as uuidv4 } from 'uuid';
import { pool } from '../../../shared/databases/client';

interface CreatePasswordInput {
    workspaceId: string;
    password: string;
    name?: string;
    url?: string;
    email?: string;
    username?: string;
    googleAuth?: boolean;
    notes?: string;
    tags?: string[];
    backupCodes?: string[];
}

export const createPassword = async (req: Request, res: Response) => {
    try {
        const userId = (req as any).userId;
        const input: CreatePasswordInput = req.body;

        if (!userId) {
            return res.status(401).json({
                success: false,
                error: 'Unauthorized - userId not found',
            });
        }

        // Validate required fields
        if (!input.workspaceId || !input.password) {
            return res.status(400).json({
                error: 'Missing required fields',
                message: 'workspaceId and password are required',
            });
        }

        // Validate user exists
        const userCheck = await pool.query(
            'SELECT user_id FROM users WHERE user_id = $1',
            [userId]
        );

        if (userCheck.rows.length === 0) {
            return res.status(404).json({
                error: 'User not found',
                message: 'The specified userId does not exist',
            });
        }

        // Validate that at least username or email is provided
        if (!input.username && !input.email) {
            return res.status(400).json({
                error: 'Missing required fields',
                message: 'At least one of username or email must be provided',
            });
        }

        // Verify workspace exists
        const workspaceCheck = await pool.query(
            'SELECT workspace_id FROM workspaces WHERE workspace_id = $1',
            [input.workspaceId]
        );

        if (workspaceCheck.rows.length === 0) {
            return res.status(404).json({
                error: 'Workspace not found',
                message: 'The specified workspaceId does not exist',
            });
        }

        // Create password entry
        const passwordId = uuidv4();
        const timestamp = new Date().toISOString();

        const result = await pool.query(
            `INSERT INTO passwords 
       (password_id, workspace_id, password, name, url, email, username, google_auth, notes, tags, backup_codes, created_at, updated_at)
       VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12, $13)
       RETURNING password_id, password, name, url, email, workspace_id, created_at, updated_at, username, google_auth, notes, tags, backup_codes`,
            [
                passwordId,
                input.workspaceId,
                input.password,
                input.name || null,
                input.url || null,
                input.email || null,
                input.username || null,
                input.googleAuth || false,
                input.notes || null,
                input.tags || null,
                input.backupCodes || null,
                timestamp,
                timestamp,
            ]
        );

        if (result.rows.length === 0) {
            return res.status(500).json({
                error: 'Internal server error',
                message: 'Failed to create password',
            });
        }

        const pwd = result.rows[0];
        const passwordResponse = {
            passwordId: pwd.password_id,
            password: pwd.password,
            name: pwd.name,
            url: pwd.url,
            email: pwd.email,
            workspaceId: pwd.workspace_id,
            createdAt: pwd.created_at,
            updatedAt: pwd.updated_at,
            username: pwd.username,
            googleAuth: pwd.google_auth,
            notes: pwd.notes,
            tags: pwd.tags || [],
            backupCodes: pwd.backup_codes || [],
        };

        return res.status(201).json({
            message: 'Password created successfully',
            password: passwordResponse,
        });
    } catch (error) {
        console.error('Error creating password:', error);
        return res.status(500).json({
            error: 'Internal server error',
            message: 'Failed to create password',
        });
    }
};
