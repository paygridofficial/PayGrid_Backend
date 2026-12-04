import { SendSmtpEmail, TransactionalEmailsApi, TransactionalEmailsApiApiKeys, } from "@getbrevo/brevo";
import appSettings from "../config/environment";
import logger from "../utils/logger";
import { BRAND_NAME, buildEmailLayout, emailDetails, emailNotice, emailOtpCode, emailParagraph, escapeEmailHtml, SUPPORT_EMAIL, } from "../helper/email-templates";

export interface EmailRecipient {
  email: string;
  name?: string;
}

export interface SendEmailOptions {
  to: EmailRecipient[];
  subject: string;
  htmlContent?: string;
  textContent?: string;
  sender?: { email: string; name: string };
  replyTo?: { email: string; name?: string };
  headers?: Record<string, string>;
  tags?: string[];
}

export interface EmailSendResult {
  provider: "brevo";
  acceptedRecipients: string[];
  messageId?: string;
}

const ensureBrevoConfiguration = (): void => {
  if (!appSettings.brevo.apiKey || !appSettings.brevo.email || !appSettings.brevo.name) throw new Error("Email service is not configured correctly.")
};

const formatMoney = (amount: number, currency: string): string => {
  try {
    return new Intl.NumberFormat("en-NG", {
      style: "currency",
      currency,
      maximumFractionDigits: 2,
    }).format(amount);
  } catch {
    return `${currency} ${amount.toLocaleString("en-NG")}`;
  }
};

export class BrevoEmailService {
  private client: TransactionalEmailsApi | null = null;

  private readonly defaultSender = {
    name: appSettings.brevo.name,
    email: appSettings.brevo.email,
  };

  private getClient(): TransactionalEmailsApi {
    if (!this.client) {
      ensureBrevoConfiguration();
      const client = new TransactionalEmailsApi();
      client.setApiKey(TransactionalEmailsApiApiKeys.apiKey, appSettings.brevo.apiKey);
      this.client = client;
    }

    return this.client;
  }

  private sanitizeRecipients(recipients: EmailRecipient[]): EmailRecipient[] {
    const normalizedRecipients = recipients
      .map((recipient) => ({
        email: recipient.email.trim().toLowerCase(),
        name: recipient.name?.trim(),
      }))
      .filter((recipient) => recipient.email.length > 0);

    if (normalizedRecipients.length === 0) throw new Error("No valid email recipients were provided.");
    return normalizedRecipients;
  }

  async sendEmail(options: SendEmailOptions): Promise<EmailSendResult> {
    const recipients = this.sanitizeRecipients(options.to);
    if (!options.htmlContent && !options.textContent) throw new Error("Email content is missing.");
    const message = new SendSmtpEmail();
    message.sender = options.sender ?? this.defaultSender;
    message.to = recipients.map((recipient) => ({
      email: recipient.email,
      name: recipient.name,
    }));
    message.subject = options.subject;
    message.htmlContent = options.htmlContent;
    message.textContent = options.textContent
      ? `${options.textContent}\n\nNeed help? Contact ${SUPPORT_EMAIL}.`
      : undefined;
    message.replyTo = options.replyTo ?? {
      email: SUPPORT_EMAIL,
      name: BRAND_NAME,
    };
    message.headers = options.headers;
    message.tags = options.tags;

    try {
      const response = await this.getClient().sendTransacEmail(message);
      const messageId = "messageId" in response ? String(response.messageId ?? "") : undefined;

      logger.info("Transactional email sent successfully.", {
        provider: "brevo",
        subject: options.subject,
        recipients: recipients.map((recipient) => recipient.email),
        messageId,
      });

      return {
        provider: "brevo",
        acceptedRecipients: recipients.map((recipient) => recipient.email),
        messageId,
      };
    } catch (error) {
      logger.error("Transactional email delivery failed.", {
        provider: "brevo",
        subject: options.subject,
        recipients: recipients.map((recipient) => recipient.email),
        error: error instanceof Error ? error.message : String(error),
      });

      throw new Error("Failed to send transactional email.");
    }
  }

  async sendOtpEmail(email: string, otp: string, name?: string): Promise<EmailSendResult> {
    const safeName = escapeEmailHtml(name?.trim() || "there");
    const htmlContent = buildEmailLayout({
      title: "Verify your email",
      previewText: `Your verification code is: ${otp}.`,
      eyebrow: "ACCOUNT VERIFICATION",
      bodyHtml: `
        ${emailParagraph(`Hello ${safeName},`)}
        ${emailParagraph("Use the verification code below to confirm your email address and continue setting up your account.")}
        ${emailOtpCode(otp)}
        ${emailNotice("This code expires in 10 minutes. For your security, do not share it with anyone.", "neutral")}
        ${emailParagraph("If you did not request this code, you can safely ignore this email.", "font-size: 14px;")}
      `,
    });

    return this.sendEmail({
      to: [{ email, name }],
      subject: "Verify your email | PayGrid",
      htmlContent,
      textContent: `Hello ${name ?? "there"},\n\nYour verification code is ${otp}. It expires in 10 minutes. Do not share this code with anyone.`,
      tags: ["business-otp"],
    });
  }

  async sendPasswordResetEmail(email: string, otp: string, name?: string): Promise<EmailSendResult> {
    const safeName = escapeEmailHtml(name?.trim() || "there");
    const htmlContent = buildEmailLayout({
      title: "Reset your password",
      previewText: `Your password reset code is ${otp}.`,
      eyebrow: "SECURITY",
      bodyHtml: `
        ${emailParagraph(`Hello ${safeName},`)}
        ${emailParagraph("We received a request to reset your password. Use the code below to continue.")}
        ${emailOtpCode(otp)}
        ${emailNotice("This code expires in 10 minutes. If you did not request a password reset, no action is required.", "warning")}
      `,
    });

    return this.sendEmail({
      to: [{ email, name }],
      subject: "Reset your password | PayGrid",
      htmlContent,
      textContent: `Hello ${name ?? "there"},\n\nYour PayGrid password reset code is ${otp}. It expires in 10 minutes. If you did not request this, ignore this email.`,
      tags: ["business-password-reset"],
    });
  }

  async sendWelcomeEmail(email: string, name?: string): Promise<EmailSendResult> {
    const safeName = escapeEmailHtml(name?.trim() || "there");
    const htmlContent = buildEmailLayout({
      title: "Welcome to PayGrid",
      previewText: "Your registration is complete.",
      eyebrow: "ONBOARDING COMPLETE",
      bodyHtml: `
        ${emailParagraph(`Hello ${safeName},`)}
        ${emailParagraph("Your account setup is complete—welcome aboard! You can now access your dashboard to complete your kyc.")}
      `,
    });

    return this.sendEmail({
      to: [{ email, name }],
      subject: "Welcome to PayGrid, registration is complete",
      htmlContent,
      textContent: `Hello ${name ?? "there"},\n\nPayGrid. Your account registration is complete.\n\nGo to dashboard to complete your kyc.`,
      tags: ["welcome-email", "registration-complete"],
    });
  }

  async sendPaymentSuccessEmail(options: {
    email: string;
    name?: string;
    amount: number;
    currency: string;
    reference: string;
    trackingId: string;
    deliveryCode: string;
  }): Promise<EmailSendResult> {
    const safeName = escapeEmailHtml(options.name?.trim() || "there");
    const amount = formatMoney(options.amount, options.currency);
    const subject = "Payment confirmed | PayGrid";
    const htmlContent = buildEmailLayout({
      title: "Payment received",
      previewText: "Your payment has been confirmed.",
      eyebrow: "PAYMENT UPDATE",
      bodyHtml: `
        ${emailParagraph(`Hello ${safeName},`)}
        ${emailParagraph("Your payment has been confirmed. The money is now held safely by PayGrid and will only be released to the seller after you receive your order.")}
        ${emailDetails([
          { label: "Amount", value: amount },
          { label: "Reference", value: options.reference },
          { label: "Tracking ID", value: options.trackingId },
        ])}
        ${emailParagraph("Your delivery code:")}
        ${emailOtpCode(options.deliveryCode)}
        ${emailNotice("Keep this code private. Only give it to the rider when the item is with you and you have checked that it is exactly what you ordered. Once the seller enters the code, your payment is released.", "warning")}
        ${emailParagraph("Use your tracking ID on the Track my order page to see the status of your order.", "font-size: 14px;")}
      `,
    });

    return this.sendEmail({
      to: [{ email: options.email, name: options.name }],
      subject,
      htmlContent,
      textContent: `Hello ${options.name ?? "there"},\n\nYour payment has been confirmed. Amount: ${amount}. Reference: ${options.reference}. Tracking ID: ${options.trackingId}. Delivery code: ${options.deliveryCode}.\n\nKeep this code private. Only give it to the rider when the item is with you and you have checked that it is exactly what you ordered.`,
      tags: ["payment-success"],
    });
  }

  async sendBusinessPaymentAlertEmail(options: {
    email: string;
    name?: string;
    customerName: string;
    amount: number;
    currency: string;
    reference: string;
  }): Promise<EmailSendResult> {
    const safeName = escapeEmailHtml(options.name?.trim() || "there");
    const amount = formatMoney(options.amount, options.currency);
    const htmlContent = buildEmailLayout({
      title: "New payment received",
      previewText: `${options.customerName} has paid ${amount}.`,
      eyebrow: "NEW ORDER",
      bodyHtml: `
        ${emailParagraph(`Hello ${safeName},`)}
        ${emailParagraph("A customer has paid for an order. The money is now held safely by PayGrid.")}
        ${emailDetails([
          { label: "Customer", value: options.customerName },
          { label: "Amount", value: amount },
          { label: "Reference", value: options.reference },
        ])}
        ${emailNotice("Please prepare and send out the order. You will be paid when the customer gives the delivery code on handover.", "success")}
      `,
    });

    return this.sendEmail({
      to: [{ email: options.email, name: options.name }],
      subject: "New payment received | PayGrid",
      htmlContent,
      textContent: `Hello ${options.name ?? "there"},\n\nA customer has paid for an order. Customer: ${options.customerName}. Amount: ${amount}. Reference: ${options.reference}. The money is held by PayGrid. Please prepare and send out the order.`,
      tags: ["business-payment-alert"],
    });
  }

  async sendPaymentFailureEmail(options: {
    email: string;
    name?: string;
    amount: number;
    currency: string;
    reference: string;
    failureReason?: string;
  }): Promise<EmailSendResult> {
    const safeName = escapeEmailHtml(options.name?.trim() || "there");
    const amount = formatMoney(options.amount, options.currency);
    const failureReason = options.failureReason?.trim();
    const htmlContent = buildEmailLayout({
      title: "We couldn’t confirm your payment",
      previewText: `Payment update for reference ${options.reference}.`,
      eyebrow: "PAYMENT ATTENTION REQUIRED",
      bodyHtml: `
        ${emailParagraph(`Hello ${safeName},`)}
        ${emailParagraph("We could not confirm your payment.")}
        ${emailDetails([
          { label: "Amount", value: amount },
          { label: "Reference", value: options.reference },
          ...(failureReason ? [{ label: "Reason", value: failureReason }] : []),
        ])}
        ${emailNotice("Please try again. If your account was debited, contact support and include the payment reference above.", "warning")}
      `,
    });

    return this.sendEmail({
      to: [{ email: options.email, name: options.name }],
      subject: "Action needed: payment could not be confirmed",
      htmlContent,
      textContent: `Hello ${options.name ?? "there"},\n\nWe could not confirm your payment. Amount: ${amount}. Reference: ${options.reference}.${failureReason ? ` Reason: ${failureReason}.` : ""} If your account was debited, contact support.`,
      tags: ["payment-failed"],
    });
  }
}

export const brevoEmailService = new BrevoEmailService();
