import { Request, Response } from 'express';
import { pool } from '../../../shared/databases/client';

interface UpdatePasswordInput {
    password?: string;
    name?: string;
    url?: string;
    email?: string;
    username?: string;
    googleAuth?: boolean;
    notes?: string;
    tags?: string[];
    backupCodes?: string[];
}

export const updatePassword = async (req: Request, res: Response) => {
    try {
        const userId = (req as any).userId;
        const { passwordId } = req.params;
        const input: UpdatePasswordInput = req.body;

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

        // Get existing password
        const existingResult = await pool.query(
            'SELECT password_id, workspace_id FROM passwords WHERE password_id = $1',
            [passwordId]
        );

        if (existingResult.rows.length === 0) {
            return res.status(404).json({
                error: 'Password not found',
                message: 'The specified password does not exist',
            });
        }

        // Build update query
        const updateFields: string[] = [];
        const updateValues: any[] = [];
        let paramIndex = 1;

        if (input.password !== undefined) {
            updateFields.push(`password = $${paramIndex}`);
            updateValues.push(input.password);
            paramIndex++;
        }

        if (input.name !== undefined) {
            updateFields.push(`name = $${paramIndex}`);
            updateValues.push(input.name || null);
            paramIndex++;
        }

        if (input.url !== undefined) {
            updateFields.push(`url = $${paramIndex}`);
            updateValues.push(input.url || null);
            paramIndex++;
        }

        if (input.email !== undefined) {
            updateFields.push(`email = $${paramIndex}`);
            updateValues.push(input.email || null);
            paramIndex++;
        }

        if (input.username !== undefined) {
            updateFields.push(`username = $${paramIndex}`);
            updateValues.push(input.username || null);
            paramIndex++;
        }

        if (input.googleAuth !== undefined) {
            updateFields.push(`google_auth = $${paramIndex}`);
            updateValues.push(input.googleAuth);
            paramIndex++;
        }

        if (input.notes !== undefined) {
            updateFields.push(`notes = $${paramIndex}`);
            updateValues.push(input.notes || null);
            paramIndex++;
        }

        if (input.tags !== undefined) {
            updateFields.push(`tags = $${paramIndex}`);
            updateValues.push(input.tags || null);
            paramIndex++;
        }

        if (input.backupCodes !== undefined) {
            updateFields.push(`backup_codes = $${paramIndex}`);
            updateValues.push(input.backupCodes || null);
            paramIndex++;
        }

        // Add updated_at
        updateFields.push(`updated_at = $${paramIndex}`);
        updateValues.push(new Date().toISOString());
        paramIndex++;

        // Add passwordId to the query
        updateValues.push(passwordId);

        if (updateFields.length === 1) {
            // Only updated_at, no actual updates
            return res.status(400).json({
                error: 'No fields to update',
                message: 'At least one field must be provided for update',
            });
        }

        const updateQuery = `
      UPDATE passwords 
      SET ${updateFields.join(', ')}
      WHERE password_id = $${paramIndex}
      RETURNING password_id, password, name, url, email, workspace_id, created_at, updated_at, username, google_auth, notes, tags, backup_codes
    `;

        const result = await pool.query(updateQuery, updateValues);

        if (result.rows.length === 0) {
            return res.status(500).json({
                error: 'Internal server error',
                message: 'Failed to update password',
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

        return res.status(200).json({
            message: 'Password updated successfully',
            password: passwordResponse,
        });
    } catch (error) {
        console.error('Error updating password:', error);
        return res.status(500).json({
            error: 'Internal server error',
            message: 'Failed to update password',
        });
    }
};
