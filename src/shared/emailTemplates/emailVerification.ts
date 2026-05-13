/**
 * Email Template: Email Verification
 */
interface EmailVerificationTemplateParams {
  verificationLink: string;
  firstName?: string;
}

export const getEmailVerificationTemplate = ({
  verificationLink,
  firstName
}: EmailVerificationTemplateParams) => {
  const htmlBody = `
<!DOCTYPE html>
<html>
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>Verify Your Email</title>
</head>
<body style="margin: 0; padding: 0; font-family: Arial, sans-serif; background-color: #f4f4f4;">
  <table role="presentation" width="100%" cellspacing="0" cellpadding="0" border="0">
    <tr>
      <td align="center" style="padding: 40px 0;">
        <table role="presentation" width="600" cellspacing="0" cellpadding="0" border="0" style="background-color: #ffffff; border-radius: 8px; box-shadow: 0 2px 4px rgba(0,0,0,0.1);">
          <!-- Header -->
          <tr>
            <td align="center" style="padding: 40px 40px 20px 40px;">
              <h1 style="margin: 0; color: #333333; font-size: 28px; font-weight: 600;">Verify Your Email</h1>
            </td>
          </tr>
          <!-- Body -->
          <tr>
            <td style="padding: 0 40px 20px 40px;">
              ${firstName ? `<p style="margin: 0 0 20px 0; color: #666666; font-size: 16px; line-height: 24px;">
                Hi ${firstName},
              </p>` : ''}
              <p style="margin: 0 0 20px 0; color: #666666; font-size: 16px; line-height: 24px;">
                Welcome to Pepcut! Thank you for signing up. Please verify your email address to complete your registration.
              </p>
            </td>
          </tr>
          <!-- CTA Button -->
          <tr>
            <td align="center" style="padding: 20px 40px 30px 40px;">
              <a href="${verificationLink}" style="display: inline-block; padding: 15px 40px; background-color: #007bff; color: #ffffff; text-decoration: none; border-radius: 5px; font-weight: 600; font-size: 16px;">Verify Email</a>
            </td>
          </tr>
          <!-- Footer -->
          <tr>
            <td style="padding: 0 40px 20px 40px;">
              <p style="margin: 0 0 10px 0; color: #666666; font-size: 14px; line-height: 20px;">
                Or copy and paste this link in your browser:
              </p>
              <p style="margin: 0 0 20px 0; color: #007bff; font-size: 12px; line-height: 18px; word-break: break-all;">
                ${verificationLink}
              </p>
              <p style="margin: 0 0 20px 0; color: #666666; font-size: 14px; line-height: 20px;">
                This link will expire in 24 hours.
              </p>
              <p style="margin: 0; color: #666666; font-size: 14px; line-height: 20px;">
                If you did not create this account, please ignore this email.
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
Verify Your Email
${firstName ? `
Hi ${firstName},
` : ''}
Welcome to Pepcut! Thank you for signing up. Please verify your email address to complete your registration.

Verify Email: ${verificationLink}

This link will expire in 24 hours.

If you did not create this account, please ignore this email.

For security reasons, never share this link with anyone. Pepcut will never ask for this link via email.

© ${new Date().getFullYear()} Pepcut. All rights reserved.
  `;

  return {
    subject: 'Verify Your Email - Pepcut',
    htmlBody,
    textBody,
  };
};
