import { SESClient, SendEmailCommand, SendBulkTemplatedEmailCommand } from '@aws-sdk/client-ses';
import { emailServiceConfig, validateEmailServiceConfig } from './config';

/**
 * Initialize SES Client with configured credentials
 */
const initializeSESClient = () => {
  return new SESClient({
    region: emailServiceConfig.aws.region,
    credentials: {
      accessKeyId: emailServiceConfig.aws.credentials.accessKeyId || '',
      secretAccessKey: emailServiceConfig.aws.credentials.secretAccessKey || '',
    },
  });
};

let sesClient = initializeSESClient();

/**
 * Validate configuration on module load
 */
try {
  if (!validateEmailServiceConfig()) {
    console.warn('[Email Service] Email service configuration incomplete. Email operations may fail.');
  }
} catch (error) {
  console.warn('[Email Service] Configuration validation error:', error);
}

// Types
interface EmailParams {
  to: string | string[];
  subject: string;
  htmlBody?: string;
  textBody?: string;
  from?: string;
}

interface BulkEmailParams {
  subject: string;
  htmlBody?: string;
  textBody?: string;
  recipients: Array<{
    email: string;
    variables?: Record<string, string>;
  }>;
  from?: string;
}

interface SendEmailResult {
  messageId: string;
  success: boolean;
}

interface BulkEmailResult {
  bulkEmailId: string;
  totalRecipients: number;
  successfulRecipients: number;
  failedRecipients: Array<{
    email: string;
    error: string;
  }>;
}

/**
 * Send a single email
 * @param params Email parameters
 * @returns Promise with message ID and success status
 */
export const sendSingleEmail = async (
  params: EmailParams
): Promise<SendEmailResult> => {
  try {
    // Check if email service is enabled
    if (!emailServiceConfig.features.enabled) {
      console.log('[Email Service] Email service is disabled');
      return {
        messageId: 'disabled',
        success: true,
      };
    }

    const { to, subject, htmlBody, textBody, from = emailServiceConfig.email.defaultFrom } = params;

    // Validate that at least one body is provided
    if (!htmlBody && !textBody) {
      throw new Error('At least one of htmlBody or textBody must be provided');
    }

    // Build email body: prefer htmlBody if both provided, otherwise use whichever is available
    const emailBody: any = {};
    if (htmlBody) {
      emailBody.Html = {
        Data: htmlBody,
        Charset: emailServiceConfig.email.charset,
      };
    }
    if (textBody) {
      emailBody.Text = {
        Data: textBody,
        Charset: emailServiceConfig.email.charset,
      };
    }

    const emailParams = {
      Source: from,
      Destination: {
        ToAddresses: Array.isArray(to) ? to : [to],
      },
      Message: {
        Subject: {
          Data: subject,
          Charset: emailServiceConfig.email.charset,
        },
        Body: emailBody,
      },
    };

    const command = new SendEmailCommand(emailParams);
    const response = await sesClient.send(command);

    if (emailServiceConfig.features.verbose) {
      console.log(
        `[Email Service] Single email sent successfully to ${
          Array.isArray(to) ? to.join(', ') : to
        } (MessageId: ${response.MessageId})`
      );
    }

    return {
      messageId: response.MessageId || '',
      success: true,
    };
  } catch (error) {
    console.error('[Email Service] Error sending single email:', error);
    throw new Error(
      `Failed to send email: ${error instanceof Error ? error.message : 'Unknown error'}`
    );
  }
};

/**
 * Send bulk emails to multiple recipients
 * @param params Bulk email parameters
 * @returns Promise with bulk email results
 */
export const sendBulkEmails = async (
  params: BulkEmailParams
): Promise<BulkEmailResult> => {
  const { subject, htmlBody, textBody, recipients, from = emailServiceConfig.email.defaultFrom } = params;

  const failedRecipients: Array<{ email: string; error: string }> = [];
  let successfulRecipients = 0;

  try {
    if (!recipients || recipients.length === 0) {
      throw new Error('No recipients provided for bulk email');
    }

    // Send emails sequentially to maintain rate limits and track failures
    for (const recipient of recipients) {
      try {
        await sendSingleEmail({
          to: recipient.email,
          subject: replaceVariables(subject, recipient.variables),
          htmlBody: htmlBody ? replaceVariables(htmlBody, recipient.variables) : undefined,
          textBody: textBody ? replaceVariables(textBody, recipient.variables) : undefined,
          from,
        });
        successfulRecipients++;
      } catch (error) {
        failedRecipients.push({
          email: recipient.email,
          error: error instanceof Error ? error.message : 'Unknown error',
        });
      }
    }

    console.log(
      `[Email Service] Bulk email completed: ${successfulRecipients}/${recipients.length} sent successfully`
    );

    return {
      bulkEmailId: `bulk-${Date.now()}`,
      totalRecipients: recipients.length,
      successfulRecipients,
      failedRecipients,
    };
  } catch (error) {
    console.error('[Email Service] Error sending bulk emails:', error);
    throw new Error(
      `Failed to send bulk emails: ${
        error instanceof Error ? error.message : 'Unknown error'
      }`
    );
  }
};

/**
 * Send email with template support
 * @param to Email recipient(s)
 * @param subject Email subject
 * @param template Template function that returns { htmlBody, textBody }
 * @param from From email address
 * @returns Promise with message ID and success status
 */
export const sendEmailWithTemplate = async (
  to: string | string[],
  subject: string,
  template: () => { htmlBody: string; textBody: string },
  from?: string
): Promise<SendEmailResult> => {
  try {
    const { htmlBody, textBody } = template();
    return await sendSingleEmail({
      to,
      subject,
      htmlBody,
      textBody,
      from,
    });
  } catch (error) {
    console.error('[Email Service] Error sending templated email:', error);
    throw new Error(
      `Failed to send templated email: ${
        error instanceof Error ? error.message : 'Unknown error'
      }`
    );
  }
};

/**
 * Send bulk emails with template support
 * @param recipients Array of recipients with optional variables
 * @param subject Email subject
 * @param template Template function that returns { htmlBody, textBody }
 * @param from From email address
 * @returns Promise with bulk email results
 */
export const sendBulkEmailsWithTemplate = async (
  recipients: Array<{ email: string; variables?: Record<string, string> }>,
  subject: string,
  template: (variables?: Record<string, string>) => { htmlBody: string; textBody: string },
  from?: string
): Promise<BulkEmailResult> => {
  try {
    // Generate HTML and text bodies for each recipient using template
    const emailsWithBodies = recipients.map((recipient) => ({
      ...recipient,
      ...template(recipient.variables),
    }));

    // Convert to format expected by sendBulkEmails
    const bulkParams: BulkEmailParams = {
      subject,
      htmlBody: emailsWithBodies[0]?.htmlBody || '',
      textBody: emailsWithBodies[0]?.textBody || '',
      recipients: emailsWithBodies.map((email) => ({
        email: email.email,
        variables: {
          htmlBody: email.htmlBody,
          textBody: email.textBody,
        },
      })),
      from: from || emailServiceConfig.email.defaultFrom,
    };

    // Send each email individually since templates are pre-rendered
    const failedRecipients: Array<{ email: string; error: string }> = [];
    let successfulRecipients = 0;

    for (const email of emailsWithBodies) {
      try {
        await sendSingleEmail({
          to: email.email,
          subject,
          htmlBody: email.htmlBody,
          textBody: email.textBody,
          from,
        });
        successfulRecipients++;
      } catch (error) {
        failedRecipients.push({
          email: email.email,
          error: error instanceof Error ? error.message : 'Unknown error',
        });
      }
    }

    console.log(
      `[Email Service] Bulk templated email completed: ${successfulRecipients}/${emailsWithBodies.length} sent successfully`
    );

    return {
      bulkEmailId: `bulk-template-${Date.now()}`,
      totalRecipients: emailsWithBodies.length,
      successfulRecipients,
      failedRecipients,
    };
  } catch (error) {
    console.error('[Email Service] Error sending bulk templated emails:', error);
    throw new Error(
      `Failed to send bulk templated emails: ${
        error instanceof Error ? error.message : 'Unknown error'
      }`
    );
  }
};

/**
 * Replace variables in text
 * @param text Text containing variables
 * @param variables Variables to replace
 * @returns Text with variables replaced
 */
const replaceVariables = (
  text: string,
  variables?: Record<string, string>
): string => {
  if (!variables) return text;

  let result = text;
  Object.entries(variables).forEach(([key, value]) => {
    result = result.replace(new RegExp(`{{${key}}}`, 'g'), value);
  });
  return result;
};

// Export types for external use
export type { EmailParams, BulkEmailParams, SendEmailResult, BulkEmailResult };

// Export configuration from config file
export { emailServiceConfig, validateEmailServiceConfig, getEmailConfig } from './config';
