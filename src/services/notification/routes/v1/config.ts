/**
 * Email Service Configuration
 * Environment variables:
 * - AWS_REGION: AWS region for SES (default: us-east-1)
 * - AWS_ACCESS_KEY_ID: AWS access key
 * - AWS_SECRET_ACCESS_KEY: AWS secret key
 * - EMAIL_FROM: Default from email address (default: Pepcut <noreply@pepcut.com>)
 */

export const emailServiceConfig = {
  // AWS SES Configuration
  aws: {
    region: process.env.AWS_REGION || 'us-east-1',
    credentials: {
      accessKeyId: process.env.AWS_ACCESS_KEY_ID,
      secretAccessKey: process.env.AWS_SECRET_ACCESS_KEY,
    },
  },

  // Email Configuration
  email: {
    defaultFrom: process.env.EMAIL_FROM || 'Pepcut <noreply@pepcut.com>',
    charset: 'UTF-8',
    defaultReplyTo: process.env.EMAIL_REPLY_TO || 'support@pepcut.com',
  },

  // Rate limiting and batch configuration
  batch: {
    // Maximum emails per batch
    maxPerBatch: parseInt(process.env.EMAIL_MAX_PER_BATCH || '50', 10),
    // Delay between emails in milliseconds (to respect SES rate limits)
    delayBetweenEmails: parseInt(process.env.EMAIL_DELAY_BETWEEN_MS || '0', 10),
    // Retry configuration
    maxRetries: parseInt(process.env.EMAIL_MAX_RETRIES || '3', 10),
    retryDelayMs: parseInt(process.env.EMAIL_RETRY_DELAY_MS || '1000', 10),
  },

  // Feature flags
  features: {
    // Enable/disable email sending
    enabled: process.env.EMAIL_ENABLED !== 'false',
    // Log all email operations
    verbose: process.env.EMAIL_VERBOSE === 'true',
  },
};

/**
 * Validate email service configuration
 * @returns true if all required configurations are present
 */
export const validateEmailServiceConfig = (): boolean => {
  const { aws, email } = emailServiceConfig;

  if (!aws.credentials.accessKeyId || !aws.credentials.secretAccessKey) {
    console.error('[Email Config] Missing AWS credentials (AWS_ACCESS_KEY_ID, AWS_SECRET_ACCESS_KEY)');
    return false;
  }

  if (!email.defaultFrom) {
    console.error('[Email Config] Missing default from email address (EMAIL_FROM)');
    return false;
  }

  return true;
};

/**
 * Get email configuration
 * @returns Email service configuration object
 */
export const getEmailConfig = () => emailServiceConfig;
