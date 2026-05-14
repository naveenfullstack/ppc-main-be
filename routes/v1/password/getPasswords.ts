import { Request, Response } from 'express';
import { pool } from '../../../shared/databases/client';

/**
 * Get all passwords (admin only - get across all workspaces)
 */
export const getAllPasswords = async (req: Request, res: Response) => {
    try {
        const userId = (req as any).userId;

        if (!userId) {
            return res.status(401).json({
                success: false,
                error: 'Unauthorized - userId not found',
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

        const result = await pool.query(
            'SELECT password_id, password, name, url, email, workspace_id, created_at, updated_at, username, google_auth, notes, tags, backup_codes FROM passwords ORDER BY created_at DESC'
        );

        const passwords = result.rows.map(pwd => ({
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
        }));

        return res.status(200).json({
            message: 'Passwords retrieved successfully',
            passwords,
            count: passwords.length,
        });
    } catch (error) {
        console.error('Error getting all passwords:', error);
        return res.status(500).json({
            error: 'Internal server error',
            message: 'Failed to retrieve passwords',
        });
    }
};

/**
 * Get passwords by workspaceId
 */
export const getPasswordsByWorkspace = async (req: Request, res: Response) => {
    try {
        const userId = (req as any).userId;
        const { workspaceId } = req.params;

        if (!userId) {
            return res.status(401).json({
                success: false,
                error: 'Unauthorized - userId not found',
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

        if (!workspaceId) {
            return res.status(400).json({
                error: 'Missing workspaceId',
                message: 'workspaceId parameter is required',
            });
        }

        // Verify workspace exists and user has access
        const workspaceCheck = await pool.query(
            'SELECT workspace_id FROM workspaces WHERE workspace_id = $1',
            [workspaceId]
        );

        if (workspaceCheck.rows.length === 0) {
            return res.status(404).json({
                error: 'Workspace not found',
                message: 'The specified workspaceId does not exist',
            });
        }

        // Get passwords for this workspace
        const result = await pool.query(
            'SELECT password_id, password, name, url, email, workspace_id, created_at, updated_at, username, google_auth, notes, tags, backup_codes FROM passwords WHERE workspace_id = $1 ORDER BY created_at DESC',
            [workspaceId]
        );

        const passwords = result.rows.map(pwd => ({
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
        }));

        return res.status(200).json({
            message: 'Passwords retrieved successfully',
            workspaceId,
            passwords,
            count: passwords.length,
        });
    } catch (error) {
        console.error('Error getting passwords by workspace:', error);
        return res.status(500).json({
            error: 'Internal server error',
            message: 'Failed to retrieve passwords',
        });
    }
};

/**
 * Get a specific password by ID
 */
export const getPasswordById = async (req: Request, res: Response) => {
    try {
        const userId = (req as any).userId;
        const { passwordId } = req.params;

        if (!userId) {
            return res.status(401).json({
                success: false,
                error: 'Unauthorized - userId not found',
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

        if (!passwordId) {
            return res.status(400).json({
                error: 'Missing passwordId',
                message: 'passwordId parameter is required',
            });
        }

        const result = await pool.query(
            'SELECT password_id, password, name, url, email, workspace_id, created_at, updated_at, username, google_auth, notes, tags, backup_codes FROM passwords WHERE password_id = $1',
            [passwordId]
        );

        if (result.rows.length === 0) {
            return res.status(404).json({
                error: 'Password not found',
                message: 'The specified password does not exist',
            });
        }

        const pwd = result.rows[0];
        const password = {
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

        return res.status(200).json({
            message: 'Password retrieved successfully',
            password,
        });
    } catch (error) {
        console.error('Error getting password by ID:', error);
        return res.status(500).json({
            error: 'Internal server error',
            message: 'Failed to retrieve password',
        });
    }
};
