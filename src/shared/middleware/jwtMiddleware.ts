import { Request, Response, NextFunction } from 'express';
import jwt from 'jsonwebtoken';

// Extend Express Request to include decoded token
declare global {
    namespace Express {
        interface Request {
            user?: any;
            token?: string;
        }
    }
}

//  JWT Authentication Middleware

export const jwtMiddleware = (
    req: Request,
    res: Response,
    next: NextFunction
): void => {
    try {
        // Get Authorization header
        const authHeader = req.headers.authorization;

        // Error: No Authorization header provided
        if (!authHeader) {
            res.status(401).json({
                success: false,
                error: 'Missing Authorization header',
                message: 'Authorization header is required',
                code: 'NO_AUTH_HEADER',
                timestamp: new Date().toISOString(),
            });
            return;
        }

        // Extract Bearer token
        const tokenParts = authHeader.split(' ');

        // Error: Invalid Authorization header format
        if (tokenParts.length !== 2 || tokenParts[0].toLowerCase() !== 'bearer') {
            res.status(401).json({
                success: false,
                error: 'Invalid Authorization header format',
                message: 'Expected format: Bearer <token>',
                code: 'INVALID_AUTH_FORMAT',
                timestamp: new Date().toISOString(),
            });
            return;
        }

        const token = tokenParts[1];

        // Error: Token is empty
        if (!token) {
            res.status(401).json({
                success: false,
                error: 'Empty token',
                message: 'Token cannot be empty',
                code: 'EMPTY_TOKEN',
                timestamp: new Date().toISOString(),
            });
            return;
        }

        // Get JWT_SECRET from environment
        const jwtSecret = process.env.JWT_SECRET;
        if (!jwtSecret) {
            console.error('JWT_SECRET not configured in environment variables');
            res.status(500).json({
                success: false,
                error: 'Server configuration error',
                message: 'JWT_SECRET is not configured',
                code: 'SERVER_ERROR',
                timestamp: new Date().toISOString(),
            });
            return;
        }

        try {
            // Verify and decode the token
            const decoded = jwt.verify(token, jwtSecret) as any;

            // Check if token has expiry information
            if (decoded.exp) {
                // Convert exp (seconds) to milliseconds and compare with current time
                const expiryTime = new Date(decoded.exp * 1000);
                const currentTime = new Date();

                // Error: Token has expired
                if (currentTime > expiryTime) {
                    res.status(401).json({
                        success: false,
                        error: 'Token expired',
                        message: `Token expired at ${expiryTime.toISOString()}`,
                        code: 'TOKEN_EXPIRED',
                        expiredAt: expiryTime.toISOString(),
                        timestamp: new Date().toISOString(),
                    });
                    return;
                }

                // Calculate remaining time (in seconds)
                const remainingTime = Math.floor((expiryTime.getTime() - currentTime.getTime()) / 1000);

                // Attach token data to request
                req.user = decoded;
                req.token = token;
                (req as any).userId = decoded.user_id || decoded.userId;

                // Attach remaining time to request for logging/monitoring
                (req as any).tokenRemainingTime = remainingTime;
            } else {
                // Token doesn't have expiry but is valid
                req.user = decoded;
                req.token = token;
                (req as any).userId = decoded.user_id || decoded.userId;
            }

            // Proceed to next middleware/route
            next();

        } catch (verifyError: any) {
            // Handle JWT verification errors
            if (verifyError.name === 'TokenExpiredError') {
                res.status(401).json({
                    success: false,
                    error: 'Token expired',
                    message: `Token expired at ${verifyError.expiredAt}`,
                    code: 'TOKEN_EXPIRED',
                    expiredAt: verifyError.expiredAt,
                    timestamp: new Date().toISOString(),
                });
                return;
            }

            if (verifyError.name === 'JsonWebTokenError') {
                res.status(401).json({
                    success: false,
                    error: 'Invalid token',
                    message: verifyError.message,
                    code: 'INVALID_TOKEN',
                    timestamp: new Date().toISOString(),
                });
                return;
            }

            if (verifyError.name === 'NotBeforeError') {
                res.status(401).json({
                    success: false,
                    error: 'Token not yet valid',
                    message: `Token will be valid at ${verifyError.date}`,
                    code: 'TOKEN_NOT_YET_VALID',
                    validFrom: verifyError.date,
                    timestamp: new Date().toISOString(),
                });
                return;
            }

            // Generic JWT verification error
            res.status(401).json({
                success: false,
                error: 'Token verification failed',
                message: verifyError.message,
                code: 'VERIFICATION_ERROR',
                timestamp: new Date().toISOString(),
            });
            return;
        }

    } catch (error: any) {
        console.error('JWT Middleware Error:', error);
        res.status(500).json({
            success: false,
            error: 'Internal server error',
            message: 'An unexpected error occurred while processing the token',
            code: 'INTERNAL_ERROR',
            timestamp: new Date().toISOString(),
        });
    }
};


// Generate a JWT token for testing/response purposes

export const generateToken = (payload: any, expiresIn?: string): string => {
    const jwtSecret = process.env.JWT_SECRET;
    if (!jwtSecret) {
        throw new Error('JWT_SECRET is not configured');
    }

    return jwt.sign(payload, jwtSecret, {
        expiresIn: (expiresIn || process.env.JWT_EXPIRES_IN || '7d') as any,
    });
};

export default jwtMiddleware;
