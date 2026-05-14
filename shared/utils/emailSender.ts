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

interface SendEmailOptions {
  to: string | string[];
  subject: string;
  html: string;
}

export const sendEmail = async (options: SendEmailOptions) => {
  try {
    const { to, subject, html } = options;
    const sesClient = getSESClient();

    // Basic validation
    if (!to || !subject || !html) {
      throw new Error('Missing required fields: to, subject, and html');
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

    return {
      success: true,
      message: 'Email sent successfully',
      data: response,
    };
  } catch (error: any) {
    console.error('SES Error:', error);

    throw new Error(`Failed to send email: ${error.message}`);
  }
};
