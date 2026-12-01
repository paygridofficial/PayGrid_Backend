"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.buildEmailLayout = exports.emailFallbackLink = exports.emailDetails = exports.emailNotice = exports.emailOtpCode = exports.emailButton = exports.emailParagraph = exports.escapeEmailHtml = exports.SUPPORT_EMAIL = exports.BRAND_NAME = void 0;
const environment_1 = __importDefault(require("../config/environment"));
exports.BRAND_NAME = environment_1.default.brevo.name;
exports.SUPPORT_EMAIL = environment_1.default.brevo.email;
const escapeEmailHtml = (value) => value
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
exports.escapeEmailHtml = escapeEmailHtml;
const emailParagraph = (content, extraStyle = "") => `
  <p style="margin: 0 0 18px; color: #425047; font-size: 16px; line-height: 1.7; ${extraStyle}">
    ${content}
  </p>
`;
exports.emailParagraph = emailParagraph;
const emailButton = (label, url, color = "#315f43") => {
    const safeLabel = (0, exports.escapeEmailHtml)(label);
    const safeUrl = (0, exports.escapeEmailHtml)(url);
    return `
    <table role="presentation" cellpadding="0" cellspacing="0" border="0" style="margin: 26px 0;">
      <tr>
        <td bgcolor="${color}" style="border-radius: 8px; text-align: center;">
          <a href="${safeUrl}" target="_blank" style="display: inline-block; padding: 14px 24px; color: #ffffff; font-size: 15px; font-weight: 700; line-height: 1.2; text-decoration: none; border-radius: 8px;">
            ${safeLabel}
          </a>
        </td>
      </tr>
    </table>
  `;
};
exports.emailButton = emailButton;
const emailOtpCode = (otp) => `
  <table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="margin: 24px 0;">
    <tr>
      <td style="padding: 22px 16px; background-color: #f2f7f3; border: 1px solid #d7e6db; border-radius: 10px; color: #244a32; font-family: 'Courier New', monospace; font-size: 32px; font-weight: 700; letter-spacing: 8px; text-align: center;">
        ${(0, exports.escapeEmailHtml)(otp)}
      </td>
    </tr>
  </table>
`;
exports.emailOtpCode = emailOtpCode;
const emailNotice = (content, tone = "neutral") => {
    const palette = {
        neutral: { background: "#f7f8f7", border: "#dfe5e1", color: "#425047" },
        success: { background: "#f0f8f2", border: "#b9ddc2", color: "#245b32" },
        warning: { background: "#fff8ec", border: "#f2d39b", color: "#704b0b" },
    }[tone];
    return `
    <div style="margin: 22px 0; padding: 15px 17px; background-color: ${palette.background}; border: 1px solid ${palette.border}; border-left: 4px solid ${palette.color}; border-radius: 8px; color: ${palette.color}; font-size: 14px; line-height: 1.6;">
      ${content}
    </div>
  `;
};
exports.emailNotice = emailNotice;
const emailDetails = (rows) => `
  <table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="margin: 24px 0; border: 1px solid #e1e7e3; border-radius: 10px; border-collapse: separate; overflow: hidden;">
    ${rows.map((row, index) => `
      <tr>
        <td style="width: 34%; padding: 12px 16px; background-color: #f7f9f7; border-bottom: ${index === rows.length - 1 ? "0" : "1px solid #e7ebe8"}; color: #68736c; font-size: 13px; font-weight: 700; vertical-align: top;">
          ${(0, exports.escapeEmailHtml)(row.label)}
        </td>
        <td style="padding: 12px 16px; border-bottom: ${index === rows.length - 1 ? "0" : "1px solid #e7ebe8"}; color: #233029; font-size: 14px; line-height: 1.5; vertical-align: top;">
          ${(0, exports.escapeEmailHtml)(row.value)}
        </td>
      </tr>
    `).join("")}
  </table>
`;
exports.emailDetails = emailDetails;
const emailFallbackLink = (url) => {
    const safeUrl = (0, exports.escapeEmailHtml)(url);
    return `
    <p style="margin: 18px 0 0; color: #718078; font-size: 12px; line-height: 1.6;">
      If the button does not work, copy and paste this link into your browser:<br />
      <a href="${safeUrl}" target="_blank" style="color: #315f43; text-decoration: underline; word-break: break-all;">${safeUrl}</a>
    </p>
  `;
};
exports.emailFallbackLink = emailFallbackLink;
const buildEmailLayout = ({ title, previewText, bodyHtml, eyebrow = exports.BRAND_NAME, }) => {
    const safeTitle = (0, exports.escapeEmailHtml)(title);
    const safePreviewText = (0, exports.escapeEmailHtml)(previewText);
    const safeEyebrow = (0, exports.escapeEmailHtml)(eyebrow);
    const safeBrandName = (0, exports.escapeEmailHtml)(exports.BRAND_NAME);
    return `<!doctype html>
          <html lang="en">
            <head>
              <meta charset="utf-8" />
              <meta name="viewport" content="width=device-width, initial-scale=1" />
              <meta name="color-scheme" content="light" />
              <meta name="supported-color-schemes" content="light" />
              <title>${safeTitle}</title>
              <style>
                @media only screen and (max-width: 620px) {
                  .email-shell { width: 100% !important; border-radius: 0 !important; }
                  .email-header { padding: 26px 22px !important; }
                  .email-content { padding: 30px 22px 26px !important; }
                  .email-footer { padding: 22px !important; }
                }
              </style>
            </head>
            <body style="margin: 0; padding: 0; background-color: #eef3ef; font-family: Arial, Helvetica, sans-serif; -webkit-font-smoothing: antialiased;">
              <div style="display: none; max-height: 0; overflow: hidden; opacity: 0; color: transparent;">${safePreviewText}</div>
              <table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="width: 100%; background-color: #eef3ef;">
                <tr>
                  <td align="center" style="padding: 34px 14px;">
                    <table role="presentation" width="620" cellpadding="0" cellspacing="0" border="0" class="email-shell" style="width: 620px; max-width: 620px; background-color: #ffffff; border: 1px solid #dfe7e1; border-radius: 14px; box-shadow: 0 10px 32px rgba(30, 58, 40, 0.08); overflow: hidden;">
                      <tr>
                        <td class="email-header" style="padding: 30px 38px; background-color: #315f43;">
                          <table role="presentation" cellpadding="0" cellspacing="0" border="0">
                            <tr>
                              <td style="width: 46px; height: 46px; background-color: #f29b2e; border-radius: 10px; color: #173421; font-size: 15px; font-weight: 800; letter-spacing: 0.5px; text-align: center; vertical-align: middle;">PG</td>
                              <td style="padding-left: 14px; color: #ffffff; font-size: 20px; font-weight: 700; letter-spacing: -0.2px; vertical-align: middle;">${safeBrandName}</td>
                            </tr>
                          </table>
                        </td>
                      </tr>
                      <tr>
                        <td style="height: 5px; background-color: #f29b2e; font-size: 0; line-height: 0;">&nbsp;</td>
                      </tr>
                      <tr>
                        <td class="email-content" style="padding: 40px 38px 34px;">
                          <p style="margin: 0 0 10px; color: #c46f0c; font-size: 12px; font-weight: 800; letter-spacing: 1.4px; line-height: 1.3; text-transform: uppercase;">${safeEyebrow}</p>
                          <h1 style="margin: 0 0 22px; color: #18271e; font-size: 28px; font-weight: 750; letter-spacing: -0.6px; line-height: 1.25;">${safeTitle}</h1>
                          ${bodyHtml}
                          <p style="margin: 30px 0 0; color: #425047; font-size: 15px; line-height: 1.7;">
                            Warm regards,<br />
                            <strong style="color: #263b2d;">The ${safeBrandName} Team</strong>
                          </p>
                        </td>
                      </tr>
                      <tr>
                        <td class="email-footer" style="padding: 24px 38px; background-color: #f7f9f7; border-top: 1px solid #e3e9e5;">
                          <p style="margin: 0; color: #78827c; font-size: 12px; line-height: 1.6;">
                            Need help? <a href="mailto:${exports.SUPPORT_EMAIL}" style="color: #315f43; font-weight: 700; text-decoration: none;">${exports.SUPPORT_EMAIL}</a>
                          </p>
                        </td>
                      </tr>
                    </table>
                  </td>
                </tr>
              </table>
            </body>
          </html>`;
};
exports.buildEmailLayout = buildEmailLayout;
