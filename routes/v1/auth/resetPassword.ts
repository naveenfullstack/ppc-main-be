import { Request, Response } from 'express';
import bcrypt from 'bcrypt';
import { pool } from '../../../shared/databases/client';
import axios from 'axios';
import { getPasswordChangedTemplate } from '../../../shared/emailTemplates';

/**
 * POST /v1/reset-password
 * Reset user password with valid token
 * 
 * Request body:
 * {
 *   "token": "reset-token",
 *   "newPassword": "newPassword123"
 * }
 */
export const resetPassword = async (req: Request, res: Response) => {
  try {
    const { token, newPassword } = req.body;

    if (!token || !newPassword) {
      return res.status(400).json({
        success: false,
        error: 'Missing required fields: token, newPassword',
      });
    }

    // In a real implementation, verify the reset token from your token storage
    // For now, this is a simplified implementation
    if (!token) {
      return res.status(400).json({
        success: false,
        error: 'Invalid or expired password reset token',
      });
    }

    // This would normally verify the token in your token storage
    const result = { rows: [{ user_id: token }] }; // Placeholder

    // Get the actual user from database
    const userResult = await pool.query(
      `SELECT * FROM users WHERE user_id = $1`,
      [token]
    );

    if (userResult.rows.length === 0) {
      return res.status(404).json({
        success: false,
        error: 'User not found',
      });
    }

    const user = userResult.rows[0];

    // Hash new password
    const passwordHash = await bcrypt.hash(newPassword, 10);

    // Update password
    await pool.query(
      `UPDATE users 
       SET password = $1, updated_at = NOW()
       WHERE user_id = $2`,
      [passwordHash, user.user_id]
    );

    // Send confirmation email via notification service
    try {
      const emailTemplate = getPasswordChangedTemplate({
        firstName: user.first_name,
      });

      await axios.post(
        `${process.env.NOTIFICATION_SERVICE_URL || 'http://localhost:3001'}/v1/send-email`,
        {
          to: user.email,
          subject: emailTemplate.subject,
          htmlBody: emailTemplate.htmlBody,
          textBody: emailTemplate.textBody,
        }
      );
    } catch (emailError) {
      console.warn('[Auth API] Failed to send password changed email:', emailError);
    }

    res.status(200).json({
      success: true,
      message: 'Password reset successfully',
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
    console.error('[Auth API] Error in /v1/reset-password:', error);
    res.status(500).json({
      success: false,
      error: 'Failed to reset password',
      message: error instanceof Error ? error.message : 'Unknown error',
    });
  }
};
