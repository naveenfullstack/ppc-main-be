import { Request, Response, NextFunction } from 'express';
import jwt from 'jsonwebtoken';
import { pool } from '../databases/client';
import { tables } from '../databases/tables';

declare global {
  namespace Express {
    interface Request {
      apiKey?: {
        keyId: string;
        workspaceId: string;
        keyName: string;
        expiryDate: string | null;
      };
    }
  }
}

export const apiKeyMiddleware = async (
  req: Request,
  res: Response,
  next: NextFunction,
): Promise<void> => {
  try {
    const authHeader = req.headers.authorization;
    if (!authHeader) {
      res.status(401).json({ error: 'Missing Authorization header' });
      return;
    }

    const tokenParts = authHeader.split(' ');
    if (tokenParts.length !== 2 || tokenParts[0].toLowerCase() !== 'bearer') {
      res.status(401).json({ error: 'Invalid Authorization header format' });
      return;
    }

    const token = tokenParts[1];
    if (!token) {
      res.status(401).json({ error: 'Empty token' });
      return;
    }

    const jwtSecret = process.env.JWT_SECRET;
    if (!jwtSecret) {
      res.status(500).json({ error: 'JWT_SECRET is not configured' });
      return;
    }

    try {
      const decoded = jwt.verify(token, jwtSecret) as any;

      const result = await pool.query(
        `SELECT key_id, workspace_id, key_name, expire_date
         FROM ${tables.API_KEYS}
         WHERE hashed_key = $1 AND is_active = true`,
        [token],
      );

      if (result.rowCount === 0) {
        res.status(401).json({ error: 'Invalid or inactive API key' });
        return;
      }

      const row = result.rows[0];
      req.apiKey = {
        keyId: row.key_id,
        workspaceId: row.workspace_id,
        keyName: row.key_name,
        expiryDate: row.expire_date ? new Date(row.expire_date).toISOString() : null,
      };
      next();
    } catch (verifyError: any) {
      if (verifyError.name === 'TokenExpiredError') {
        res.status(401).json({ error: 'API key expired', expiredAt: verifyError.expiredAt });
        return;
      }
      res.status(401).json({ error: 'Invalid API key', message: verifyError.message });
    }
  } catch (error) {
    console.error('API Key Middleware error:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
};
