import { Request, Response } from 'express';
import jwt from 'jsonwebtoken';
import { v4 as uuidv4 } from 'uuid';
import { pool } from '../../../shared/databases/client';
import axios from 'axios';
import { getWelcomeTemplate } from '../../../shared/emailTemplates';

/**
 * POST /v1/google
 * Google OAuth login/signup
 * 
 * Request body:
 * {
 *   "email": "user@gmail.com",
 *   "firstName": "John",
 *   "lastName": "Doe",
 *   "googleId": "google-id",
 *   "profileImage": "image-url",
 *   "rememberMe": false
 * }
 */
export const googleAuth = async (req: Request, res: Response) => {
  try {
    const { email, firstName, lastName, googleId, profileImage, rememberMe } = req.body;

    // Validate required fields
    if (!email || !firstName || !lastName || !googleId) {
      return res.status(400).json({
        success: false,
        error: 'Missing required fields: email, firstName, lastName, googleId',
      });
    }

    // Check if user exists by email
    const existingUser = await pool.query(
      'SELECT * FROM users WHERE email = $1',
      [email]
    );

    let user;
    let isNewAccount = false;

    if (existingUser.rows.length > 0) {
      // Login: User exists
      user = existingUser.rows[0];

      // Update is_google_auth if not already set
      if (!user.is_google_auth) {
        await pool.query(
          'UPDATE users SET is_google_auth = true, updated_at = NOW() WHERE user_id = $1',
          [user.user_id]
        );
      }

      // Update last login
      await pool.query(
        'UPDATE users SET last_login = NOW() WHERE user_id = $1',
        [user.user_id]
      );

      // Update profile image if provided
      if (profileImage) {
        await pool.query(
          'UPDATE users SET profile_image = $1, updated_at = NOW() WHERE user_id = $2',
          [profileImage, user.user_id]
        );
        user.profile_image = profileImage;
      }
    } else {
      // Signup: Create new user
      const userId = uuidv4();
      isNewAccount = true;

      await pool.query(
        `INSERT INTO users (user_id, email, first_name, last_name, is_google_auth, is_blocked, profile_image, created_at, updated_at)
         VALUES ($1, $2, $3, $4, $5, $6, $7, NOW(), NOW())`,
        [userId, email, firstName, lastName, true, false, profileImage || null]
      );

      user = {
        userId,
        email,
        first_name: firstName,
        last_name: lastName,
        is_google_auth: true,
        is_blocked: false,
        profile_image: profileImage || null,
      };

      // Send welcome email
      try {
        const emailTemplate = getWelcomeTemplate({
          firstName,
          appUrl: process.env.APP_URL || 'http://localhost:3000',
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
        console.warn('[Auth API] Failed to send welcome email:', emailError);
      }
    }

    // Generate JWT token with expiry based on rememberMe
    const tokenExpiry = rememberMe ? '30d' : '24h';
    const token = jwt.sign(
      { userId: user.user_id, email: user.email },
      process.env.JWT_SECRET || 'your-secret-key',
      { expiresIn: tokenExpiry }
    );

    res.status(200).json({
      success: true,
      message: isNewAccount ? 'User created successfully' : 'Login successful',
      token,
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
        profileImage: user.profile_image || null,
      },
    });
  } catch (error) {
    console.error('[Auth API] Error in /v1/google-auth:', error);
    res.status(500).json({
      success: false,
      error: 'Failed to authenticate with Google',
      message: error instanceof Error ? error.message : 'Unknown error',
    });
  }
};
