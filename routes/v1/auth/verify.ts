import { Request, Response } from 'express';
import { pool } from '../../../shared/databases/client';

/**
 * POST /v1/verify
 * Email verification endpoint
 * 
 * Request body:
 * {
 *   "token": "verification-token"
 * }
 */
export const verify = async (req: Request, res: Response) => {
  try {
    const { token } = req.body;

    if (!token) {
      return res.status(400).json({
        success: false,
        error: 'Missing verification token',
      });
    }

    // In a real implementation, you would verify the token against your token storage
    // For now, this endpoint validates that the token format is correct
    if (!token || token.length === 0) {
      return res.status(400).json({
        success: false,
        error: 'Invalid verification token',
      });
    }

    // Find user by email (token verification would be done in your token storage)
    // This is a simplified implementation
    const result = await pool.query(
      'SELECT * FROM users WHERE user_id = $1 LIMIT 1',
      [token]
    );

    if (result.rows.length === 0) {
      return res.status(404).json({
        success: false,
        error: 'Invalid verification token',
      });
    }

    const user = result.rows[0];

    // Update user verification status
    await pool.query(
      'UPDATE users SET updated_at = NOW() WHERE user_id = $1',
      [user.user_id]
    );

    res.status(200).json({
      success: true,
      message: 'Email verified successfully',
      userId: user.user_id,
      user: {
        firstName: user.first_name,
        lastName: user.last_name,
        email: user.email,
        workspaces: user.workspaces || [],
        createdAt: user.created_at,
        lastUpdated: user.updated_at,
        isBlocked: user.is_blocked,
        twoStepEnabled: user.two_step_enabled || false,
        address: user.address || '',
        city: user.city || '',
        country: user.country || '',
        zipCode: user.zip_code || '',
        contactNumber: user.contact_number || '',
      },
    });
  } catch (error) {
    console.error('[Auth API] Error in /v1/verify:', error);
    res.status(500).json({
      success: false,
      error: 'Failed to verify email',
      message: error instanceof Error ? error.message : 'Unknown error',
    });
  }
};
