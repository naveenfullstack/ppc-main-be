import { Request, Response } from 'express';
import { SESClient, SendEmailCommand } from '@aws-sdk/client-ses';
import dotenv from 'dotenv';

dotenv.config();

// Initialize SES client (uses env variables)
const getSESClient = () => {
  const accessKeyId = process.env.AWS_ACCESS_KEY_ID;
  const secretAccessKey = process.env.AWS_SECRET_ACCESS_KEY;

  if (!accessKeyId || !secretAccessKey) {
    throw new Error(
      `AWS credentials not found. AWS_ACCESS_KEY_ID: ${accessKeyId?.length || 0} chars, AWS_SECRET_ACCESS_KEY: ${secretAccessKey?.length || 0} chars`
    );
  }

  return new SESClient({
    region: process.env.AWS_REGION || 'us-east-1',
    credentials: {
      accessKeyId,
      secretAccessKey,
    },
  });
};

export const sendSingleEmail = async (req: Request, res: Response) => {
  try {
    const { to, subject, html } = req.body;
    const sesClient = getSESClient();

    // Basic validation
    if (!to || !subject || !html) {
      return res.status(400).json({
        success: false,
        message: 'Missing required fields: to, subject, and at least one of (htmlBody, textBody)',
      });
    }

    const params = {
      Source: 'Pepcut <noreply@pepcut.com>', // static sender
      Destination: {
        ToAddresses: Array.isArray(to) ? to : [to],
      },
      Message: {
        Subject: {
          Data: subject,
          Charset: 'UTF-8',
        },
        Body: {
          Html: {
            Data: html,
            Charset: 'UTF-8',
          },
        },
      },
    };

    const command = new SendEmailCommand(params);
    const response = await sesClient.send(command);

    return res.status(200).json({
      success: true,
      message: 'Email sent successfully',
      data: response,
    });
  } catch (error: any) {
    console.error('SES Error:', error);

    return res.status(500).json({
      success: false,
      message: 'Failed to send email',
      error: error.message,
    });
  }
};