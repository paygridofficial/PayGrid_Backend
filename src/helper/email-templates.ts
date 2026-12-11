// 

import appSettings from "../config/environment";

export const BRAND_NAME = appSettings.brevo.name;
export const SUPPORT_EMAIL = appSettings.brevo.email;

/**
 * Optional: a hosted PNG of the PayGrid logo mark (about 96x96, transparent background).
 * Set EMAIL_LOGO_URL in your environment to use it. If it is empty, the logo is drawn
 * with plain HTML below, which needs no hosting and works in every email app.
 */
const LOGO_URL = appSettings.cloudinary.logoUrl?.trim() || "";

/* ---------- PayGrid brand palette (same values as the web app) ---------- */
const COLOR = {
  deepTeal: "#174C4F",
  oceanTeal: "#286F6A",
  softMint: "#63B8A5",
  warmIvory: "#F6F8F5",
  paleSage: "#E8F3EF",
  charcoal: "#172B2B",
  body: "#3A4E4E", // charcoal, softened for paragraphs
  muted: "#6B7F7D", // captions and labels
  line: "#DCE9E4", // borders and dividers
  success: "#1F7A5C",
  successSoft: "#E3F4ED",
  error: "#C84B31",
  errorSoft: "#FBECE8",
  warning: "#B45309",
  warningSoft: "#FEF3C7",
  white: "#FFFFFF",
};

const FONT_BODY = "'Inter', 'Segoe UI', Roboto, Helvetica, Arial, sans-serif";
const FONT_HEADING = "'Bricolage Grotesque', 'Inter', 'Segoe UI', Roboto, Helvetica, Arial, sans-serif";
const FONT_MONO = "'SFMono-Regular', Menlo, Consolas, 'Courier New', monospace";

export const escapeEmailHtml = (value: string): string => value
  .replace(/&/g, "&amp;")
  .replace(/</g, "&lt;")
  .replace(/>/g, "&gt;")
  .replace(/"/g, "&quot;")
  .replace(/'/g, "&#39;");

export const emailParagraph = (content: string, extraStyle = ""): string => `
  <p style="margin: 0 0 18px; color: ${COLOR.body}; font-family: ${FONT_BODY}; font-size: 16px; line-height: 1.7; ${extraStyle}">
    ${content}
  </p>
`;

export const emailButton = (label: string, url: string, color = COLOR.deepTeal): string => {
  const safeLabel = escapeEmailHtml(label);
  const safeUrl = escapeEmailHtml(url);

  return `
    <table role="presentation" cellpadding="0" cellspacing="0" border="0" style="margin: 28px 0;">
      <tr>
        <td bgcolor="${color}" style="border-radius: 10px; text-align: center;">
          <a href="${safeUrl}" target="_blank" style="display: inline-block; padding: 15px 28px; color: ${COLOR.white}; font-family: ${FONT_BODY}; font-size: 15px; font-weight: 700; line-height: 1.2; text-decoration: none; border-radius: 10px;">
            ${safeLabel}
          </a>
        </td>
      </tr>
    </table>
  `;
};

export const emailOtpCode = (otp: string): string => `
  <table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="margin: 26px 0;">
    <tr>
      <td align="center" bgcolor="${COLOR.paleSage}" style="padding: 22px 16px 24px; background-color: ${COLOR.paleSage}; border: 1px solid ${COLOR.line}; border-radius: 14px; text-align: center;">
        <div style="margin: 0 0 10px; color: ${COLOR.oceanTeal}; font-family: ${FONT_BODY}; font-size: 11px; font-weight: 700; letter-spacing: 1.6px; line-height: 1.2; text-transform: uppercase;">Your code</div>
        <div class="otp-code" style="color: ${COLOR.deepTeal}; font-family: ${FONT_MONO}; font-size: 34px; font-weight: 700; letter-spacing: 10px; line-height: 1.2; padding-left: 10px;">${escapeEmailHtml(otp)}</div>
      </td>
    </tr>
  </table>
`;

export type EmailNoticeTone = "neutral" | "success" | "warning" | "danger";

export const emailNotice = (content: string, tone: EmailNoticeTone = "neutral"): string => {
  const palette = {
    neutral: { background: COLOR.paleSage, border: COLOR.line, accent: COLOR.oceanTeal, color: COLOR.charcoal },
    success: { background: COLOR.successSoft, border: "#BFE3D2", accent: COLOR.success, color: "#14513C" },
    warning: { background: COLOR.warningSoft, border: "#F6DE8D", accent: COLOR.warning, color: "#7A3A06" },
    danger: { background: COLOR.errorSoft, border: "#F3CBC1", accent: COLOR.error, color: "#8A301D" },
  }[tone];

  return `
    <table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="margin: 24px 0;">
      <tr>
        <td bgcolor="${palette.accent}" width="4" style="width: 4px; background-color: ${palette.accent}; border-radius: 4px 0 0 4px; font-size: 0; line-height: 0;">&nbsp;</td>
        <td bgcolor="${palette.background}" style="padding: 15px 18px; background-color: ${palette.background}; border: 1px solid ${palette.border}; border-left: 0; border-radius: 0 10px 10px 0; color: ${palette.color}; font-family: ${FONT_BODY}; font-size: 14px; line-height: 1.65;">
          ${content}
        </td>
      </tr>
    </table>
  `;
};

export const emailDetails = (rows: Array<{ label: string; value: string }>): string => `
  <table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="margin: 26px 0; background-color: ${COLOR.warmIvory}; border: 1px solid ${COLOR.line}; border-radius: 12px; border-collapse: separate;">
    ${rows.map((row, index) => `
      <tr>
        <td style="width: 36%; padding: 13px 18px; border-bottom: ${index === rows.length - 1 ? "0" : `1px solid ${COLOR.line}`}; color: ${COLOR.muted}; font-family: ${FONT_BODY}; font-size: 13px; font-weight: 600; line-height: 1.5; vertical-align: top;">
          ${escapeEmailHtml(row.label)}
        </td>
        <td style="padding: 13px 18px; border-bottom: ${index === rows.length - 1 ? "0" : `1px solid ${COLOR.line}`}; color: ${COLOR.charcoal}; font-family: ${FONT_BODY}; font-size: 14px; font-weight: 600; line-height: 1.5; vertical-align: top; word-break: break-word;">
          ${escapeEmailHtml(row.value)}
        </td>
      </tr>
    `).join("")}
  </table>
`;

export const emailFallbackLink = (url: string): string => {
  const safeUrl = escapeEmailHtml(url);

  return `
    <p style="margin: 18px 0 0; color: ${COLOR.muted}; font-family: ${FONT_BODY}; font-size: 12px; line-height: 1.6;">
      If the button does not work, copy and paste this link into your browser:<br />
      <a href="${safeUrl}" target="_blank" style="color: ${COLOR.oceanTeal}; text-decoration: underline; word-break: break-all;">${safeUrl}</a>
    </p>
  `;
};

/** The PayGrid mark: four tiles, drawn with table cells so it renders in every email app. */
const logoMark = (): string => {
  if (LOGO_URL) {
    return `<img src="${escapeEmailHtml(LOGO_URL)}" width="34" height="34" alt="" style="display: block; width: 34px; height: 34px; border: 0;" />`;
  }

  // "Light" variant of the logo, for use on the deep teal header.
  const tile = (fill: string, stroke: string, radius: string): string =>
    `<td width="11" height="11" bgcolor="${fill}" style="width: 11px; height: 11px; background-color: ${fill}; border: 1px solid ${stroke}; border-radius: ${radius}; font-size: 0; line-height: 0;">&nbsp;</td>`;

  return `
    <table role="presentation" cellpadding="0" cellspacing="2" border="0">
      <tr>
        ${tile(COLOR.softMint, COLOR.softMint, "4px 0 0 0")}
        ${tile("#386668", COLOR.paleSage, "0 4px 0 0")}
      </tr>
      <tr>
        ${tile("#386668", COLOR.paleSage, "0 0 0 4px")}
        ${tile(COLOR.paleSage, COLOR.paleSage, "0 0 4px 0")}
      </tr>
    </table>
  `;
};

export interface EmailLayoutOptions {
  title: string;
  previewText: string;
  bodyHtml: string;
  eyebrow?: string;
}

export const buildEmailLayout = ({
  title,
  previewText,
  bodyHtml,
  eyebrow = BRAND_NAME,
}: EmailLayoutOptions): string => {
  const safeTitle = escapeEmailHtml(title);
  const safePreviewText = escapeEmailHtml(previewText);
  const safeEyebrow = escapeEmailHtml(eyebrow);
  const safeBrandName = escapeEmailHtml(BRAND_NAME);
  const year = new Date().getFullYear();

  return `<!doctype html>
<html lang="en" xmlns="http://www.w3.org/1999/xhtml">
  <head>
    <meta charset="utf-8" />
    <meta http-equiv="X-UA-Compatible" content="IE=edge" />
    <meta name="viewport" content="width=device-width, initial-scale=1" />
    <meta name="color-scheme" content="light" />
    <meta name="supported-color-schemes" content="light" />
    <title>${safeTitle}</title>
    <!-- Brand fonts load where the email app allows it; everything else falls back cleanly. -->
    <link href="https://fonts.googleapis.com/css2?family=Bricolage+Grotesque:wght@700&family=Inter:wght@400;600;700&display=swap" rel="stylesheet" />
    <style>
      body { margin: 0; padding: 0; -webkit-text-size-adjust: 100%; -ms-text-size-adjust: 100%; }
      table, td { mso-table-lspace: 0pt; mso-table-rspace: 0pt; }
      a { text-decoration: none; }
      @media only screen and (max-width: 620px) {
        .email-outer { padding: 0 !important; }
        .email-shell { width: 100% !important; border-radius: 0 !important; border-left: 0 !important; border-right: 0 !important; }
        .email-header { padding: 24px 22px !important; }
        .email-content { padding: 32px 22px 28px !important; }
        .email-footer { padding: 24px 22px !important; }
        .email-title { font-size: 24px !important; }
        .otp-code { font-size: 28px !important; letter-spacing: 6px !important; padding-left: 6px !important; }
      }
    </style>
  </head>
  <body style="margin: 0; padding: 0; background-color: ${COLOR.warmIvory}; font-family: ${FONT_BODY}; -webkit-font-smoothing: antialiased;">
    <div style="display: none; max-height: 0; max-width: 0; overflow: hidden; opacity: 0; mso-hide: all; font-size: 1px; line-height: 1px; color: ${COLOR.warmIvory};">
      ${safePreviewText}${"&nbsp;&zwnj;".repeat(70)}
    </div>
    <table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" bgcolor="${COLOR.warmIvory}" style="width: 100%; background-color: ${COLOR.warmIvory};">
      <tr>
        <td align="center" class="email-outer" style="padding: 36px 14px;">
          <table role="presentation" width="600" cellpadding="0" cellspacing="0" border="0" class="email-shell" style="width: 600px; max-width: 600px; background-color: ${COLOR.white}; border: 1px solid ${COLOR.line}; border-radius: 16px; overflow: hidden;">
            <tr>
              <td class="email-header" bgcolor="${COLOR.deepTeal}" style="padding: 28px 40px; background-color: ${COLOR.deepTeal};">
                <table role="presentation" cellpadding="0" cellspacing="0" border="0">
                  <tr>
                    <td style="vertical-align: middle;">${logoMark()}</td>
                    <td style="padding-left: 12px; vertical-align: middle; color: ${COLOR.warmIvory}; font-family: ${FONT_HEADING}; font-size: 23px; font-weight: 700; letter-spacing: -0.4px; line-height: 1;">${safeBrandName}</td>
                  </tr>
                </table>
              </td>
            </tr>
            <tr>
              <td bgcolor="${COLOR.softMint}" height="4" style="height: 4px; background-color: ${COLOR.softMint}; font-size: 0; line-height: 0;">&nbsp;</td>
            </tr>
            <tr>
              <td class="email-content" style="padding: 40px 40px 34px;">
                <table role="presentation" cellpadding="0" cellspacing="0" border="0" style="margin: 0 0 16px;">
                  <tr>
                    <td bgcolor="${COLOR.paleSage}" style="padding: 6px 12px; background-color: ${COLOR.paleSage}; border-radius: 999px; color: ${COLOR.oceanTeal}; font-family: ${FONT_BODY}; font-size: 11px; font-weight: 700; letter-spacing: 1.4px; line-height: 1.2; text-transform: uppercase;">${safeEyebrow}</td>
                  </tr>
                </table>
                <h1 class="email-title" style="margin: 0 0 22px; color: ${COLOR.charcoal}; font-family: ${FONT_HEADING}; font-size: 28px; font-weight: 700; letter-spacing: -0.6px; line-height: 1.25;">${safeTitle}</h1>
                ${bodyHtml}
                <table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="margin: 30px 0 0;">
                  <tr>
                    <td style="padding-top: 22px; border-top: 1px solid ${COLOR.line}; color: ${COLOR.body}; font-family: ${FONT_BODY}; font-size: 15px; line-height: 1.7;">
                      Warm regards,<br />
                      <strong style="color: ${COLOR.deepTeal};">The ${safeBrandName} Team</strong>
                    </td>
                  </tr>
                </table>
              </td>
            </tr>
            <tr>
              <td class="email-footer" bgcolor="${COLOR.warmIvory}" style="padding: 26px 40px; background-color: ${COLOR.warmIvory}; border-top: 1px solid ${COLOR.line};">
                <p style="margin: 0 0 6px; color: ${COLOR.body}; font-family: ${FONT_BODY}; font-size: 13px; line-height: 1.6;">
                  Need help? <a href="mailto:${SUPPORT_EMAIL}" style="color: ${COLOR.oceanTeal}; font-weight: 700; text-decoration: none;">${SUPPORT_EMAIL}</a>
                </p>
                <p style="margin: 0; color: ${COLOR.muted}; font-family: ${FONT_BODY}; font-size: 12px; line-height: 1.6;">
                  &copy; ${year} ${safeBrandName}. Secure payments, held safely until you are happy.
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