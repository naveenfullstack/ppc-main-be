import { Request, Response } from 'express';
import bcrypt from 'bcrypt';
import jwt from 'jsonwebtoken';
import { pool } from '../../../../databases/client';
import axios from 'axios';
import { getSendOTPTemplate } from '../../../../shared/emailTemplates';

export const login = async (req: Request, res: Response) => {
  try {
    const { email, password, rememberMe } = req.body;

    // Validation
    if (!email || !password) {
      return res.status(400).json({
        success: false,
        error: 'Missing required fields: email, password',
      });
    }

    // Ensure password is a string
    if (typeof password !== 'string') {
      return res.status(400).json({
        success: false,
        error: 'Password must be a string',
      });
    }

    // Query user from database
    const result = await pool.query(
      'SELECT * FROM users WHERE email = $1 AND is_blocked = false',
      [email]
    );

    if (result.rows.length === 0) {
      return res.status(401).json({
        success: false,
        error: 'Invalid email or password',
      });
    }

    const user = result.rows[0];

    // Check if user has a password (should always exist, but validate)
    if (!user.password) {
      return res.status(401).json({
        success: false,
        error: 'Invalid email or password',
      });
    }

    // Verify password
    const isPasswordValid = await bcrypt.compare(password, user.password);

    if (!isPasswordValid) {
      return res.status(401).json({
        success: false,
        error: 'Invalid email or password',
      });
    }

    // Check if two-step login is enabled
    if (user.two_step_enabled === true) {
      // Generate OTP (6 digits)
      const otp = Math.floor(100000 + Math.random() * 900000).toString();
      const otpExpiresAt = new Date(Date.now() + 15 * 60 * 1000); // 15 minutes

      // Save OTP to database
      await pool.query(
        `UPDATE users 
         SET otp = $1, otp_expires_at = $2, updated_at = NOW()
         WHERE user_id = $3`,
        [otp, otpExpiresAt, user.user_id]
      );

      // Send OTP email
      let emailSendError = null;
      try {
        const emailTemplate = getSendOTPTemplate({
          otp,
          firstName: user.first_name,
        });

        await axios.post(
          `${process.env.NOTIFICATION_SERVICE_URL || 'http://localhost:3002'}/notification/v1/send-email`,
          {
            to: email,
            subject: emailTemplate.subject || 'Your Two-Step Login Code',
            html: emailTemplate.htmlBody,
          }
        );
      } catch (emailError) {
        console.error('[Auth API] Failed to send OTP email:', emailError);
        emailSendError = emailError instanceof Error ? emailError.message : 'Failed to send OTP email';
      }

      // Generate temporary token valid for 15 minutes
      const tempToken = jwt.sign(
        {
          user_id: user.user_id,
          email: user.email,
          temporary: true,
        },
        process.env.JWT_SECRET || 'your-secret-key',
        { expiresIn: '15m' }
      );

      return res.status(emailSendError ? 207 : 200).json({
        success: !emailSendError,
        message: emailSendError ? 'OTP generated but failed to send email' : 'OTP sent to your email',
        twoStepEnabled: true,
        tempToken,
        ...(emailSendError && { emailError: emailSendError }),
      });
    }

    // Generate JWT token with expiry based on rememberMe
    const tokenExpiry = rememberMe ? '30d' : '24h';
    const token = jwt.sign(
      { user_id: user.user_id, email: user.email },
      process.env.JWT_SECRET || 'your-secret-key',
      { expiresIn: tokenExpiry }
    );

    // Update last login
    const now = new Date();
    await pool.query(
      'UPDATE users SET last_login = NOW() WHERE user_id = $1',
      [user.user_id]
    );

    res.status(200).json({
      success: true,
      message: 'Login successful',
      token,
      userId: user.user_id,
      user: {
        firstName: user.first_name,
        lastName: user.last_name,
        email: user.email,
        workspaces: user.workspaces || [],
        createdAt: user.created_at,
        lastUpdated: user.updated_at,
        lastLogin: now,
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
    console.error('[Auth API] Error in /v1/login:', error);
    res.status(500).json({
      success: false,
      error: 'Failed to login',
      message: error instanceof Error ? error.message : 'Unknown error',
    });
  }
};
