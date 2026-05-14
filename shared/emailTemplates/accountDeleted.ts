/**
 * Email Template: Account Deleted
 */
interface AccountDeletedTemplateParams {
  firstName?: string;
}

export const getAccountDeletedTemplate = ({ firstName }: AccountDeletedTemplateParams) => {
  const htmlBody = `
<!DOCTYPE html>
<html>
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>Account Deleted</title>
</head>
<body style="margin: 0; padding: 0; font-family: Arial, sans-serif; background-color: #f4f4f4;">
  <table role="presentation" width="100%" cellspacing="0" cellpadding="0" border="0">
    <tr>
      <td align="center" style="padding: 40px 0;">
        <table role="presentation" width="600" cellspacing="0" cellpadding="0" border="0" style="background-color: #ffffff; border-radius: 8px; box-shadow: 0 2px 4px rgba(0,0,0,0.1);">
          <!-- Header -->
          <tr>
            <td align="center" style="padding: 40px 40px 20px 40px;">
              <h1 style="margin: 0; color: #333333; font-size: 28px; font-weight: 600;">Account Deleted</h1>
            </td>
          </tr>
          <!-- Body -->
          <tr>
            <td style="padding: 0 40px 20px 40px;">
              ${firstName ? `<p style="margin: 0 0 20px 0; color: #666666; font-size: 16px; line-height: 24px;">
                Hi ${firstName},
              </p>` : ''}
              <p style="margin: 0 0 20px 0; color: #666666; font-size: 16px; line-height: 24px;">
                Your Pepcut account has been successfully deleted. All your data has been removed from our servers.
              </p>
              <p style="margin: 0 0 20px 0; color: #666666; font-size: 16px; line-height: 24px;">
                If you did not request this deletion, please contact our support team immediately.
              </p>
            </td>
          </tr>
          <!-- Security Notice -->
          <tr>
            <td style="padding: 20px 40px 40px 40px; border-top: 1px solid #eeeeee;">
              <p style="margin: 0 0 10px 0; color: #999999; font-size: 12px; line-height: 18px;">
                <strong>Need Help?</strong> If you did not initiate this deletion or if this was a mistake, please contact our support team.
              </p>
              <p style="margin: 0; color: #999999; font-size: 12px; line-height: 18px;">
                You can always create a new account with a different email address.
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
Account Deleted
${firstName ? `
Hi ${firstName},
` : ''}
Your Pepcut account has been successfully deleted. All your data has been removed from our servers.

If you did not request this deletion, please contact our support team immediately.

Need Help? If you did not initiate this deletion or if this was a mistake, please contact our support team.

You can always create a new account with a different email address.

© ${new Date().getFullYear()} Pepcut. All rights reserved.
  `;

  return {
    subject: 'Account Deleted - Pepcut',
    htmlBody,
    textBody,
  };
};
