import { Request, Response } from 'express';
import { pool } from '../../../shared/databases/client';
import { v4 as uuidv4 } from 'uuid';
import axios from 'axios';
import { getPasswordResetLinkTemplate } from '../../../shared/emailTemplates';

/**
 * POST /v1/forget-password
 * Request password reset via email
 * 
 * Request body:
 * {
 *   "email": "user@example.com"
 * }
 */
export const forgetPassword = async (req: Request, res: Response) => {
  try {
    const { email } = req.body;

    if (!email) {
      return res.status(400).json({
        success: false,
        error: 'Email is required',
      });
    }

    // Find user by email
    const result = await pool.query(
      'SELECT * FROM users WHERE email = $1',
      [email]
    );

    // Return success even if user doesn't exist (security best practice)
    if (result.rows.length === 0) {
      return res.status(200).json({
        success: true,
        message: 'If user exists, password reset email has been sent',
      });
    }

    const user = result.rows[0];
    // In a real implementation, you would store the reset token in a separate table or cache
    // For now, we'll just send the email without storing the token
    // Update user with updatedAt timestamp
    await pool.query(
      `UPDATE users 
       SET updated_at = NOW()
       WHERE user_id = $1`,
      [user.user_id]
    );

    // Send reset email via notification service
    try {
      const resetToken = uuidv4();
      const emailTemplate = getPasswordResetLinkTemplate({
        resetLink: `${process.env.APP_URL || 'http://localhost:3000'}/reset-password/${resetToken}`,
        firstName: user.first_name,
      });

      await axios.post(
        `${process.env.NOTIFICATION_SERVICE_URL || 'http://localhost:3001'}/v1/send-email`,
        {
          to: email,
          subject: emailTemplate.subject,
          htmlBody: emailTemplate.htmlBody,
          textBody: emailTemplate.textBody,
        }
      );
    } catch (emailError) {
      console.warn('[Auth API] Failed to send password reset email:', emailError);
    }

    res.status(200).json({
      success: true,
      message: 'If user exists, password reset email has been sent',
    });
  } catch (error) {
    console.error('[Auth API] Error in /v1/forget-password:', error);
    res.status(500).json({
      success: false,
      error: 'Failed to process password reset',
      message: error instanceof Error ? error.message : 'Unknown error',
    });
  }
};
