require('dotenv').config();
const { Resend } = require('resend');

const resend = new Resend(process.env.RESEND_API_KEY);

/**
 * Generates a styled HTML email body containing the OTP.
 * @param {string} name  - Recipient's display name
 * @param {string} otp   - 6-digit one-time password
 * @returns {string} HTML string
 */
function buildOtpHtml(name, otp) {
    return `
<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0"/>
  <title>Password Reset OTP</title>
</head>
<body style="margin:0;padding:0;background-color:#0f0f13;font-family:'Segoe UI',Arial,sans-serif;">
  <table width="100%" cellpadding="0" cellspacing="0" style="background:#0f0f13;padding:40px 0;">
    <tr>
      <td align="center">
        <table width="560" cellpadding="0" cellspacing="0"
               style="background:linear-gradient(145deg,#1a1a2e,#16213e);
                      border-radius:16px;
                      border:1px solid rgba(99,102,241,0.3);
                      overflow:hidden;">

          <!-- Header -->
          <tr>
            <td style="background:linear-gradient(135deg,#6366f1,#8b5cf6);
                       padding:32px 40px;text-align:center;">
              <h1 style="margin:0;color:#ffffff;font-size:24px;font-weight:700;
                         letter-spacing:0.5px;">Password Reset</h1>
            </td>
          </tr>

          <!-- Body -->
          <tr>
            <td style="padding:40px;">
              <p style="margin:0 0 12px;color:#cbd5e1;font-size:15px;">
                Hi <strong style="color:#e2e8f0;">${name}</strong>,
              </p>
              <p style="margin:0 0 28px;color:#94a3b8;font-size:14px;line-height:1.7;">
                We received a request to reset your password. Use the OTP below
                to proceed. This code is valid for <strong style="color:#e2e8f0;">10 minutes</strong>.
              </p>

              <!-- OTP Box -->
              <table width="100%" cellpadding="0" cellspacing="0">
                <tr>
                  <td align="center" style="padding:8px 0 32px;">
                    <div style="display:inline-block;
                                background:linear-gradient(135deg,rgba(99,102,241,0.15),rgba(139,92,246,0.15));
                                border:2px solid rgba(99,102,241,0.5);
                                border-radius:12px;
                                padding:20px 48px;">
                      <span style="font-size:40px;font-weight:800;
                                   letter-spacing:12px;color:#a78bfa;
                                   font-family:'Courier New',monospace;">${otp}</span>
                    </div>
                  </td>
                </tr>
              </table>

              <p style="margin:0 0 8px;color:#64748b;font-size:13px;line-height:1.6;">
                If you did not request a password reset, please ignore this email.
                Your account remains secure.
              </p>
            </td>
          </tr>

          <!-- Footer -->
          <tr>
            <td style="background:rgba(0,0,0,0.3);padding:20px 40px;text-align:center;
                       border-top:1px solid rgba(99,102,241,0.15);">
              <p style="margin:0;color:#475569;font-size:12px;">
                This is an automated message, please do not reply.
              </p>
            </td>
          </tr>

        </table>
      </td>
    </tr>
  </table>
</body>
</html>`;
}

/**
 * Sends a password-reset OTP email via Resend.
 * @param {Object} params
 * @param {string} params.toEmail  - Recipient email address
 * @param {string} params.name     - Recipient's display name
 * @param {string} params.otp      - 6-digit OTP to embed in the email
 * @returns {Promise<{id: string}>} Resend response data
 */
async function sendOtpEmail({ toEmail, name, otp }) {
    const { data, error } = await resend.emails.send({
        from: 'moockai@solvedmirror.in',
        to: [toEmail],
        subject: 'Your Password Reset OTP',
        html: buildOtpHtml(name, otp),
    });

    if (error) {
        throw new Error(`Resend error: ${error.message || JSON.stringify(error)}`);
    }

    return data;
}

module.exports = { sendOtpEmail };
