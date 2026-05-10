import { Router, Request, Response } from 'express';
import { sendSingleEmail, sendBulkEmails } from './sendEmail';

const router = Router();

router.post('/send', async (req: Request, res: Response) => {
  try {
    const { to, subject, htmlBody, textBody, from } = req.body;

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
    console.error('[Notification API] Error in /send:', error);
    res.status(500).json({
      error: 'Failed to send email',
      message: error instanceof Error ? error.message : 'Unknown error',
    });
  }
});

router.post('/send-bulk', async (req: Request, res: Response) => {
  try {
    const { subject, htmlBody, textBody, recipients, from } = req.body;

    if (!subject || !htmlBody || !textBody || !recipients || recipients.length === 0) {
      return res.status(400).json({
        error: 'Missing required fields: subject, htmlBody, textBody, recipients (non-empty array)',
      });
    }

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
    console.error('[Notification API] Error in /send-bulk:', error);
    res.status(500).json({
      error: 'Failed to send bulk emails',
      message: error instanceof Error ? error.message : 'Unknown error',
    });
  }
});

export default router;
