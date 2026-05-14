import { Request, Response } from 'express';
import { pool } from '../../../shared/databases/client';
import { v4 as uuidv4 } from 'uuid';
import jwt from 'jsonwebtoken';
import { sendEmail } from '../../../shared/utils/emailSender';
import { getSendOTPTemplate } from '../../../shared/emailTemplates';

/**
 * POST /v1/two-step-login
 * Send OTP for two-step login verification
 * 
 * Request body:
 * {
 *   "email": "user@example.com"
 * }
 */
export const sendOTP = async (req: Request, res: Response) => {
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
      'SELECT * FROM users WHERE email = $1 AND is_blocked = false',
      [email]
    );

    if (result.rows.length === 0) {
      return res.status(404).json({
        success: false,
        error: 'User not found',
      });
    }

    const user = result.rows[0];

    // Generate OTP (6 digits)
    const otp = Math.floor(100000 + Math.random() * 900000).toString();
    const sessionId = uuidv4();

    // Save OTP to database (expires in 10 minutes)
    await pool.query(
      `UPDATE users 
       SET otp = $1, otp_expires_at = NOW() + INTERVAL '10 minutes', updated_at = NOW()
       WHERE user_id = $2`,
      [otp, user.user_id]
    );

    // Send OTP email
    try {
      const emailTemplate = getSendOTPTemplate({
        otp,
        firstName: user.first_name,
      });

      await sendEmail({
        to: email,
        subject: emailTemplate.subject || 'Your Two-Step Login Code',
        html: emailTemplate.htmlBody,
      });
    } catch (emailError) {
      console.warn('[Auth API] Failed to send OTP email:', emailError);
    }

    res.status(200).json({
      success: true,
      message: 'OTP sent to your email',
      sessionId,
      email: email.replace(/(.{2})(.*)(.{2})/, '$1****$3'),
    });
  } catch (error) {
    console.error('[Auth API] Error in /v1/two-step-login:', error);
    res.status(500).json({
      success: false,
      error: 'Failed to send OTP',
      message: error instanceof Error ? error.message : 'Unknown error',
    });
  }
};

/**
 * POST /v1/two-step-login/verify
 * Verify OTP for two-step login
 * 
 * Request body:
 * {
 *   "otp": "123456"
 * }
 * 
 * Headers:
 * {
 *   "Authorization": "Bearer <tempToken>"
 * }
 */
export const verifyOTP = async (req: Request, res: Response) => {
  try {
    const { otp } = req.body;

    // Validate OTP
    if (!otp) {
      return res.status(400).json({
        success: false,
        error: 'OTP is required',
      });
    }

    // Extract userId from jwtMiddleware (already verified token)
    const userId = (req as any).userId;

    // Find user by user_id and OTP
    const result = await pool.query(
      `SELECT * FROM users 
       WHERE user_id = $1 
       AND otp = $2
       AND otp_expires_at > NOW()`,
      [userId, otp]
    );

    if (result.rows.length === 0) {
      return res.status(400).json({
        success: false,
        error: 'Invalid or expired OTP',
      });
    }

    const user = result.rows[0];

    // Clear OTP
    await pool.query(
      `UPDATE users 
       SET otp = NULL, otp_expires_at = NULL, last_login = NOW(), updated_at = NOW()
       WHERE user_id = $1`,
      [user.user_id]
    );

    // Generate JWT token
    const newToken = jwt.sign(
      { userId: user.user_id, email: user.email },
      process.env.JWT_SECRET || 'your-secret-key',
      { expiresIn: '24h' }
    );

    res.status(200).json({
      success: true,
      message: 'Two-step login successful',
      token: newToken,
      userId: user.user_id,
      user: {
        firstName: user.first_name,
        lastName: user.last_name,
        email: user.email,
        workspaces: user.workspaces || [],
        createdAt: user.created_at,
        lastUpdated: user.updated_at,
        lastLogin: user.last_login,
        isBlocked: user.is_blocked,
        twoStepEnabled: user.two_step_enabled || false,
        address: user.address || '',
        city: user.city || '',
        country: user.country || '',
        zipCode: user.zip_code || '',
        contactNumber: user.contact_number || '',
        profileImage: user.profile_image || null,
      },
    });
  } catch (error) {
    console.error('[Auth API] Error in /v1/two-step-login/verify:', error);
    res.status(500).json({
      success: false,
      error: 'Failed to verify OTP',
      message: error instanceof Error ? error.message : 'Unknown error',
    });
  }
};
