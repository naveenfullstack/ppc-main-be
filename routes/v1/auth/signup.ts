import { Request, Response } from 'express';
import bcrypt from 'bcrypt';
import jwt from 'jsonwebtoken';
import { v4 as uuidv4 } from 'uuid';
import { pool } from '../../../shared/databases/client';
import axios from 'axios';
import { getEmailVerificationTemplate } from '../../../shared/emailTemplates';

/**
 * POST /v1/signup
 * User registration endpoint
 * 
 * Request body:
 * {
 *   "email": "user@example.com",
 *   "password": "password",
 *   "name": "John Doe"
 * }
 */
export const signup = async (req: Request, res: Response) => {
  try {
    const { firstName, lastName, email, password } = req.body;

    // Validation
    if (!email || !password) {
      return res.status(400).json({
        success: false,
        error: 'Missing required fields: email, password',
      });
    }

    // Check if user already exists
    const existingUser = await pool.query(
      'SELECT * FROM users WHERE email = $1',
      [email]
    );

    if (existingUser.rows.length > 0) {
      return res.status(409).json({
        success: false,
        error: 'User with this email already exists',
      });
    }

    // Hash password
    const passwordHash = await bcrypt.hash(password, 10);
    const userId = uuidv4();

    // Create user in database
    const createdAtTimestamp = new Date();
    await pool.query(
      `INSERT INTO users (user_id, email, password, first_name, last_name, is_blocked, created_at, updated_at)
       VALUES ($1, $2, $3, $4, $5, $6, NOW(), NOW())`,
      [userId, email, passwordHash, firstName || null, lastName || null, false]
    );

    // Send verification email via notification service
    try {
      const emailTemplate = getEmailVerificationTemplate({
        verificationLink: `${process.env.APP_URL || 'http://localhost:3000'}/verify/${userId}`,
        firstName: firstName || null,
      });

      await axios.post(
        `${process.env.NOTIFICATION_SERVICE_URL || 'http://localhost:3000'}/v1/send-email`,
        {
          to: email,
          subject: emailTemplate.subject,
          htmlBody: emailTemplate.htmlBody,
          textBody: emailTemplate.textBody,
        }
      );
    } catch (emailError) {
      console.warn('[Auth API] Failed to send verification email:', emailError);
    }

    // Generate JWT token
    const token = jwt.sign(
      { userId, email },
      process.env.JWT_SECRET || 'your-secret-key',
      { expiresIn: '24h' }
    );

    res.status(201).json({
      success: true,
      message: 'User created successfully',
      token,
      userId,
      user: {
        firstName: firstName || null,
        lastName: lastName || null,
        email,
        workspaces: [],
        createdAt: createdAtTimestamp,
        lastUpdated: createdAtTimestamp,
        newAccount: true,
        isBlocked: false,
        twoStepEnabled: false,
        address: '',
        city: '',
        country: '',
        zipCode: '',
        contactNumber: '',
      },
    });
  } catch (error) {
    console.error('[Auth API] Error in /v1/signup:', error);
    res.status(500).json({
      success: false,
      error: 'Failed to create user',
      message: error instanceof Error ? error.message : 'Unknown error',
    });
  }
};
