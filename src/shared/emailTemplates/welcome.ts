/**
 * Email Template: Welcome Email
 */
interface WelcomeTemplateParams {
  firstName?: string;
  appUrl?: string;
}

export const getWelcomeTemplate = ({ 
  firstName, 
  appUrl = 'https://pepcut.com' 
}: WelcomeTemplateParams) => {
  const htmlBody = `
<!DOCTYPE html>
<html>
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>Welcome to Pepcut</title>
</head>
<body style="margin: 0; padding: 0; font-family: Arial, sans-serif; background-color: #f4f4f4;">
  <table role="presentation" width="100%" cellspacing="0" cellpadding="0" border="0">
    <tr>
      <td align="center" style="padding: 40px 0;">
        <table role="presentation" width="600" cellspacing="0" cellpadding="0" border="0" style="background-color: #ffffff; border-radius: 8px; box-shadow: 0 2px 4px rgba(0,0,0,0.1);">
          <!-- Header -->
          <tr>
            <td align="center" style="padding: 40px 40px 20px 40px;">
              <h1 style="margin: 0; color: #333333; font-size: 28px; font-weight: 600;">Welcome to Pepcut!</h1>
            </td>
          </tr>
          <!-- Body -->
          <tr>
            <td style="padding: 0 40px 20px 40px;">
              ${firstName ? `<p style="margin: 0 0 20px 0; color: #666666; font-size: 16px; line-height: 24px;">
                Hi ${firstName},
              </p>` : ''}
              <p style="margin: 0 0 20px 0; color: #666666; font-size: 16px; line-height: 24px;">
                Thank you for joining Pepcut! We're excited to have you as part of our community.
              </p>
              <p style="margin: 0 0 20px 0; color: #666666; font-size: 16px; line-height: 24px;">
                Get started by logging into your account and exploring all the features Pepcut has to offer.
              </p>
            </td>
          </tr>
          <!-- CTA Button -->
          <tr>
            <td align="center" style="padding: 20px 40px 30px 40px;">
              <a href="${appUrl}/login" style="display: inline-block; padding: 15px 40px; background-color: #007bff; color: #ffffff; text-decoration: none; border-radius: 5px; font-weight: 600; font-size: 16px;">Go to Pepcut</a>
            </td>
          </tr>
          <!-- Getting Started -->
          <tr>
            <td style="padding: 0 40px 30px 40px; border-top: 1px solid #eeeeee; margin-top: 20px;">
              <h2 style="margin: 0 0 15px 0; color: #333333; font-size: 18px; font-weight: 600;">Getting Started</h2>
              <ul style="margin: 0; padding-left: 20px; color: #666666; font-size: 14px; line-height: 24px;">
                <li style="margin-bottom: 10px;">Complete your profile</li>
                <li style="margin-bottom: 10px;">Explore our features</li>
                <li style="margin-bottom: 10px;">Join our community</li>
              </ul>
            </td>
          </tr>
          <!-- Support -->
          <tr>
            <td style="padding: 20px 40px 40px 40px; border-top: 1px solid #eeeeee;">
              <p style="margin: 0 0 10px 0; color: #999999; font-size: 12px; line-height: 18px;">
                <strong>Need Help?</strong> Our support team is here to assist you. Feel free to reach out if you have any questions.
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
Welcome to Pepcut!
${firstName ? `
Hi ${firstName},
` : ''}
Thank you for joining Pepcut! We're excited to have you as part of our community.

Get started by logging into your account and exploring all the features Pepcut has to offer.

Go to Pepcut: ${appUrl}/login

Getting Started:
- Complete your profile
- Explore our features
- Join our community

Need Help? Our support team is here to assist you. Feel free to reach out if you have any questions.

© ${new Date().getFullYear()} Pepcut. All rights reserved.
  `;

  return {
    subject: 'Welcome to Pepcut!',
    htmlBody,
    textBody,
  };
};
