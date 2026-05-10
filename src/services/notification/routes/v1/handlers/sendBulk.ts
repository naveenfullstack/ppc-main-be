import { Request, Response } from 'express';
import { sendBulkEmails } from '../sendEmail';

/**
 * POST /api/notification/v1/send-bulk
 * Send bulk emails to multiple recipients
 */
export const sendBulkEmailsHandler = async (req: Request, res: Response) => {
  try {
    const { subject, htmlBody, textBody, recipients, from } = req.body;

    // Validation
    if (!subject || (!htmlBody && !textBody) || !recipients || recipients.length === 0) {
      return res.status(400).json({
        error:
          'Missing required fields: subject, at least one of (htmlBody, textBody), and recipients (non-empty array)',
      });
    }

    // Validate recipients array
    if (!Array.isArray(recipients)) {
      return res.status(400).json({
        error: 'Recipients must be an array',
      });
    }

    const result = await sendBulkEmails({
      subject,
      htmlBody,
      textBody,
      recipients,
      from,
    });

    res.status(200).json({
      success: true,
      message: 'Bulk emails sent',
      data: result,
    });
  } catch (error) {
    console.error('[Email API] Error in /send-bulk:', error);
    res.status(500).json({
      error: 'Failed to send bulk emails',
      message: error instanceof Error ? error.message : 'Unknown error',
    });
  }
};
