import { Request, Response } from 'express';
import { pool } from '../../../shared/databases/client';

/**
 * POST /v1/verify-reset-otp
 * Verify OTP for password reset
 * 
 * Request body:
 * {
 *   "email": "user@example.com",
 *   "otp": "123456"
 * }
 */
export const verifyResetOtp = async (req: Request, res: Response) => {
  try {
    const { email, otp } = req.body;

    if (!email || !otp) {
      return res.status(400).json({
        success: false,
        error: 'Missing required fields: email, otp',
      });
    }

    // Find user by email
    const result = await pool.query(
      `SELECT * FROM users 
       WHERE email = $1 
       AND otp = $2 
       AND otp_expires_at > NOW()`,
      [email, otp]
    );

    if (result.rows.length === 0) {
      return res.status(400).json({
        success: false,
        error: 'Invalid or expired OTP',
      });
    }

    const user = result.rows[0];

    // Mark OTP as verified by clearing it
    await pool.query(
      `UPDATE users 
       SET otp = NULL, otp_expires_at = NULL, updated_at = NOW()
       WHERE user_id = $1`,
      [user.user_id]
    );

    res.status(200).json({
      success: true,
      message: 'OTP verified successfully. You can now reset your password.',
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
    console.error('[Auth API] Error in /v1/verify-reset-otp:', error);
    res.status(500).json({
      success: false,
      error: 'Failed to verify OTP',
      message: error instanceof Error ? error.message : 'Unknown error',
    });
  }
};
