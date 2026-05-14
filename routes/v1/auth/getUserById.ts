import { Request, Response } from 'express';
import { pool } from '../../../shared/databases/client';

/**
 * GET /v1/user-detail
 * Get user by ID (requires JWT)
 * 
 * Path params:
 * {
 *   "userId": "user-id"
 * }
 */
export const getUserById = async (req: Request, res: Response) => {
  try {
    const userId = (req as any).userId;

    if (!userId) {
      return res.status(400).json({
        success: false,
        error: 'User ID is required',
      });
    }

    const result = await pool.query(
      `SELECT user_id, email, first_name, last_name, workspaces, is_blocked, created_at, updated_at, s3_url, address, city, country, zip_code, contact_number, two_step_enabled, profile_image
       FROM users WHERE user_id = $1`,
      [userId]
    );

    if (result.rows.length === 0) {
      return res.status(404).json({
        success: false,
        error: 'User not found',
      });
    }

    res.status(200).json({
      success: true,
      message: 'User retrieved successfully',
      userId: result.rows[0].user_id,
      user: {
        firstName: result.rows[0].first_name,
        lastName: result.rows[0].last_name,
        email: result.rows[0].email,
        s3Url: result.rows[0].s3_url,
        address: result.rows[0].address,
        city: result.rows[0].city,
        country: result.rows[0].country,
        zipCode: result.rows[0].zip_code,
        contactNumber: result.rows[0].contact_number,
        workspaces: result.rows[0].workspaces || [],
        createdAt: result.rows[0].created_at,
        lastUpdated: result.rows[0].updated_at,
        isBlocked: result.rows[0].is_blocked,
        twoStepEnabled: result.rows[0].two_step_enabled || false,
        profileImage: result.rows[0].profile_image || null,
      },
    });
  } catch (error) {
    console.error('[Auth API] Error in GET /v1/users/:userId:', error);
    res.status(500).json({
      success: false,
      error: 'Failed to retrieve user',
      message: error instanceof Error ? error.message : 'Unknown error',
    });
  }
};
