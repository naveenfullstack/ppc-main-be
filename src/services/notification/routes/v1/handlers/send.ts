import { Request, Response } from 'express';
import { sendSingleEmail } from '../sendEmail';

/**
 * POST /api/notification/v1/send
 * Send a single email
 */
export const sendEmailHandler = async (req: Request, res: Response) => {
  try {
    const { to, subject, htmlBody, textBody, from } = req.body;

    // Validation
    if (!to || !subject || (!htmlBody && !textBody)) {
      return res.status(400).json({
        error: 'Missing required fields: to, subject, and at least one of (htmlBody, textBody)',
      });
    }

    const result = await sendSingleEmail({
      to,
      subject,
      htmlBody,
      textBody,
      from,
    });

    res.status(200).json({
      success: true,
      message: 'Email sent successfully',
      data: result,
    });
  } catch (error) {
    console.error('[Email API] Error in /send:', error);
    res.status(500).json({
      error: 'Failed to send email',
      message: error instanceof Error ? error.message : 'Unknown error',
    });
  }
};
