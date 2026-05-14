import { Request, Response } from 'express';
import { sendEmail } from '../../../shared/utils/emailSender';

export const sendSingleEmail = async (req: Request, res: Response) => {
  try {
    const { to, subject, html } = req.body;

    // Basic validation
    if (!to || !subject || !html) {
      return res.status(400).json({
        success: false,
        message: 'Missing required fields: to, subject, and at least one of (htmlBody, textBody)',
      });
    }

    const result = await sendEmail({ to, subject, html });

    return res.status(200).json(result);
  } catch (error: any) {
    console.error('SES Error:', error);

    return res.status(500).json({
      success: false,
      message: 'Failed to send email',
      error: error.message,
    });
  }
};