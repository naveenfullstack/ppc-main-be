import { Request, Response } from 'express';
import bcrypt from 'bcrypt';
import { pool } from '../../../shared/databases/client';

/**
 * PUT /v1/user
 * Update user profile (requires JWT)
 * 
 * Path params:
 * {
 *   "userId": "user-id"
 * }
 * 
 * Request body:
 * {
 *   "name": "John Doe",
 *   "email": "newemail@example.com",
 *   "currentPassword": "oldPassword123",
 *   "newPassword": "newPassword123"
 * }
 */
export const updateUser = async (req: Request, res: Response) => {
  try {
    const userId = (req as any).userId;
    const {
      firstName,
      lastName,
      email,
      currentPassword,
      newPassword,
      s3Url,
      address,
      city,
      country,
      zipCode,
      contactNumber,
      twoStepEnabled
    } = req.body;

    if (!userId) {
      return res.status(400).json({
        success: false,
        error: 'User ID is required',
      });
    }

    // Get current user
    const userResult = await pool.query(
      'SELECT * FROM users WHERE user_id = $1',
      [userId]
    );

    if (userResult.rows.length === 0) {
      return res.status(404).json({
        success: false,
        error: 'User not found',
      });
    }

    const user = userResult.rows[0];
    const updateFields: any = {};
    const values: any[] = [];
    let paramCount = 1;

    // Update firstName if provided
    if (firstName) {
      updateFields['first_name'] = `$${paramCount}`;
      values.push(firstName);
      paramCount++;
    }

    // Update lastName if provided
    if (lastName) {
      updateFields['last_name'] = `$${paramCount}`;
      values.push(lastName);
      paramCount++;
    }

    // Update s3Url if provided
    if (s3Url !== undefined) {
      updateFields['s3_url'] = `$${paramCount}`;
      values.push(s3Url);
      paramCount++;
    }

    // Update address if provided
    if (address !== undefined) {
      updateFields['address'] = `$${paramCount}`;
      values.push(address);
      paramCount++;
    }

    // Update city if provided
    if (city !== undefined) {
      updateFields['city'] = `$${paramCount}`;
      values.push(city);
      paramCount++;
    }

    // Update country if provided
    if (country !== undefined) {
      updateFields['country'] = `$${paramCount}`;
      values.push(country);
      paramCount++;
    }

    // Update zipCode if provided
    if (zipCode !== undefined) {
      updateFields['zip_code'] = `$${paramCount}`;
      values.push(zipCode);
      paramCount++;
    }

    // Update contactNumber if provided
    if (contactNumber !== undefined) {
      updateFields['contact_number'] = `$${paramCount}`;
      values.push(contactNumber);
      paramCount++;
    }

    if (twoStepEnabled !== undefined) {
      const booleanValue =
        typeof twoStepEnabled === "boolean"
          ? twoStepEnabled
          : twoStepEnabled === "true";

      updateFields["two_step_enabled"] = `$${paramCount}`;
      values.push(booleanValue);
      paramCount++;
    }

    // Update email if provided
    if (email && email !== user.email) {
      // Check if new email already exists
      const emailExists = await pool.query(
        'SELECT * FROM users WHERE email = $1 AND user_id != $2',
        [email, userId]
      );

      if (emailExists.rows.length > 0) {
        return res.status(409).json({
          success: false,
          error: 'Email already in use',
        });
      }

      updateFields['email'] = `$${paramCount}`;
      values.push(email);
      paramCount++;
    }

    // Update password if provided
    if (currentPassword && newPassword) {
      // Verify current password
      const isPasswordValid = await bcrypt.compare(currentPassword, user.password);

      if (!isPasswordValid) {
        return res.status(401).json({
          success: false,
          error: 'Current password is incorrect',
        });
      }

      const newPasswordHash = await bcrypt.hash(newPassword, 10);
      updateFields['password'] = `$${paramCount}`;
      values.push(newPasswordHash);
      paramCount++;
    }

    if (Object.keys(updateFields).length === 0) {
      return res.status(400).json({
        success: false,
        error: 'No fields to update',
      });
    }

    // Add user_id and updatedAt
    updateFields['updated_at'] = `NOW()`;

    // Build update query
    const setClause = Object.keys(updateFields)
      .map((key) => `${key} = ${updateFields[key]}`)
      .join(', ');

    values.push(userId);

    const query = `UPDATE users SET ${setClause} WHERE user_id = $${paramCount} RETURNING user_id, email, first_name, last_name, workspaces, is_blocked, created_at, updated_at, s3_url, address, city, country, zip_code, contact_number, two_step_enabled, profile_image`;

    const result = await pool.query(query, values);
    const updatedUser = result.rows[0];

    res.status(200).json({
      success: true,
      message: 'User updated successfully',
      userId: updatedUser.user_id,
      user: {
        firstName: updatedUser.first_name,
        lastName: updatedUser.last_name,
        email: updatedUser.email,
        s3Url: updatedUser.s3_url,
        address: updatedUser.address,
        city: updatedUser.city,
        country: updatedUser.country,
        zipCode: updatedUser.zip_code,
        contactNumber: updatedUser.contact_number,
        workspaces: updatedUser.workspaces || [],
        createdAt: updatedUser.created_at,
        lastUpdated: updatedUser.updated_at,
        isBlocked: updatedUser.is_blocked,
        twoStepEnabled: updatedUser.two_step_enabled || false,
        profileImage: updatedUser.profile_image || null,
      },
    });
  } catch (error) {
    console.error('[Auth API] Error in PUT /v1/users/:userId:', error);
    res.status(500).json({
      success: false,
      error: 'Failed to update user',
      message: error instanceof Error ? error.message : 'Unknown error',
    });
  }
};
