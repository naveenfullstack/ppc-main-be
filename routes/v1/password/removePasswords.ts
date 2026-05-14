import { Request, Response } from 'express';
import { pool } from '../../../shared/databases/client';

export const removePassword = async (req: Request, res: Response) => {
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

        // Get existing password to verify it exists
        const existingResult = await pool.query(
            'SELECT password_id FROM passwords WHERE password_id = $1',
            [passwordId]
        );

        if (existingResult.rows.length === 0) {
            return res.status(404).json({
                error: 'Password not found',
                message: 'The specified password does not exist',
            });
        }

        // Delete password from database
        const result = await pool.query(
            'DELETE FROM passwords WHERE password_id = $1',
            [passwordId]
        );

        return res.status(200).json({
            message: 'Password deleted successfully',
            passwordId,
        });
    } catch (error) {
        console.error('Error deleting password:', error);
        return res.status(500).json({
            error: 'Internal server error',
            message: 'Failed to delete password',
        });
    }
};
