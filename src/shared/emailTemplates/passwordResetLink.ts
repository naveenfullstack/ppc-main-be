/**
 * Email Template: Password Reset Link
 */
interface PasswordResetLinkTemplateParams {
  resetLink: string;
  firstName?: string;
}

export const getPasswordResetLinkTemplate = ({ 
  resetLink, 
  firstName 
}: PasswordResetLinkTemplateParams) => {
  const htmlBody = `
<!DOCTYPE html>
<html>
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>Reset Your Password</title>
</head>
<body style="margin: 0; padding: 0; font-family: Arial, sans-serif; background-color: #f4f4f4;">
  <table role="presentation" width="100%" cellspacing="0" cellpadding="0" border="0">
    <tr>
      <td align="center" style="padding: 40px 0;">
        <table role="presentation" width="600" cellspacing="0" cellpadding="0" border="0" style="background-color: #ffffff; border-radius: 8px; box-shadow: 0 2px 4px rgba(0,0,0,0.1);">
          <!-- Header -->
          <tr>
            <td align="center" style="padding: 40px 40px 20px 40px;">
              <h1 style="margin: 0; color: #333333; font-size: 28px; font-weight: 600;">Reset Your Password</h1>
            </td>
          </tr>
          <!-- Body -->
          <tr>
            <td style="padding: 0 40px 20px 40px;">
              ${firstName ? `<p style="margin: 0 0 20px 0; color: #666666; font-size: 16px; line-height: 24px;">
                Hi ${firstName},
              </p>` : ''}
              <p style="margin: 0 0 20px 0; color: #666666; font-size: 16px; line-height: 24px;">
                We received a request to reset your password. Click the button below to create a new password.
              </p>
            </td>
          </tr>
          <!-- CTA Button -->
          <tr>
            <td align="center" style="padding: 20px 40px 30px 40px;">
              <a href="${resetLink}" style="display: inline-block; padding: 15px 40px; background-color: #dc3545; color: #ffffff; text-decoration: none; border-radius: 5px; font-weight: 600; font-size: 16px;">Reset Password</a>
            </td>
          </tr>
          <!-- Footer -->
          <tr>
            <td style="padding: 0 40px 20px 40px;">
              <p style="margin: 0 0 10px 0; color: #666666; font-size: 14px; line-height: 20px;">
                Or copy and paste this link in your browser:
              </p>
              <p style="margin: 0 0 20px 0; color: #007bff; font-size: 12px; line-height: 18px; word-break: break-all;">
                ${resetLink}
              </p>
              <p style="margin: 0 0 20px 0; color: #666666; font-size: 14px; line-height: 20px;">
                This link will expire in <strong>1 hour</strong>.
              </p>
              <p style="margin: 0; color: #666666; font-size: 14px; line-height: 20px;">
                If you did not request a password reset, please ignore this email or contact support if you have concerns.
              </p>
            </td>
          </tr>
          <!-- Security Notice -->
          <tr>
            <td style="padding: 20px 40px 40px 40px; border-top: 1px solid #eeeeee;">
              <p style="margin: 0; color: #999999; font-size: 12px; line-height: 18px;">
                For security reasons, never share this link with anyone. Pepcut will never ask for this link via email.
              </p>
            </td>
          </tr>
        </table>
        <!-- Footer Text -->
        <table role="presentation" width="600" cellspacing="0" cellpadding="0" border="0">
          <tr>
            <td align="center" style="padding: 20px 0;">
              <p style="margin: 0; color: #999999; font-size: 12px;">
                © ${new Date().getFullYear()} Pepcut. All rights reserved.
              </p>
            </td>
          </tr>
        </table>
      </td>
    </tr>
  </table>
</body>
</html>
  `;

  const textBody = `
Reset Your Password
${firstName ? `
Hi ${firstName},
` : ''}
We received a request to reset your password. Click the link below to create a new password.

Reset Password: ${resetLink}

This link will expire in 1 hour.

If you did not request a password reset, please ignore this email or contact support if you have concerns.

For security reasons, never share this link with anyone. Pepcut will never ask for this link via email.

© ${new Date().getFullYear()} Pepcut. All rights reserved.
  `;

  return {
    subject: 'Reset Your Password - Pepcut',
    htmlBody,
    textBody,
  };
};
