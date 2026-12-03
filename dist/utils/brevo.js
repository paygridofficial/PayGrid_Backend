"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.brevoEmailService = exports.BrevoEmailService = void 0;
const brevo_1 = require("@getbrevo/brevo");
const environment_1 = __importDefault(require("../config/environment"));
const logger_1 = __importDefault(require("../utils/logger"));
const email_templates_1 = require("../helper/email-templates");
const ensureBrevoConfiguration = () => {
    if (!environment_1.default.brevo.apiKey || !environment_1.default.brevo.email || !environment_1.default.brevo.name)
        throw new Error("Email service is not configured correctly.");
};
const formatMoney = (amount, currency) => {
    try {
        return new Intl.NumberFormat("en-NG", {
            style: "currency",
            currency,
            maximumFractionDigits: 2,
        }).format(amount);
    }
    catch {
        return `${currency} ${amount.toLocaleString("en-NG")}`;
    }
};
class BrevoEmailService {
    client = null;
    defaultSender = {
        name: environment_1.default.brevo.name,
        email: environment_1.default.brevo.email,
    };
    getClient() {
        if (!this.client) {
            ensureBrevoConfiguration();
            const client = new brevo_1.TransactionalEmailsApi();
            client.setApiKey(brevo_1.TransactionalEmailsApiApiKeys.apiKey, environment_1.default.brevo.apiKey);
            this.client = client;
        }
        return this.client;
    }
    sanitizeRecipients(recipients) {
        const normalizedRecipients = recipients
            .map((recipient) => ({
            email: recipient.email.trim().toLowerCase(),
            name: recipient.name?.trim(),
        }))
            .filter((recipient) => recipient.email.length > 0);
        if (normalizedRecipients.length === 0)
            throw new Error("No valid email recipients were provided.");
        return normalizedRecipients;
    }
    async sendEmail(options) {
        const recipients = this.sanitizeRecipients(options.to);
        if (!options.htmlContent && !options.textContent)
            throw new Error("Email content is missing.");
        const message = new brevo_1.SendSmtpEmail();
        message.sender = options.sender ?? this.defaultSender;
        message.to = recipients.map((recipient) => ({
            email: recipient.email,
            name: recipient.name,
        }));
        message.subject = options.subject;
        message.htmlContent = options.htmlContent;
        message.textContent = options.textContent
            ? `${options.textContent}\n\nNeed help? Contact ${email_templates_1.SUPPORT_EMAIL}.`
            : undefined;
        message.replyTo = options.replyTo ?? {
            email: email_templates_1.SUPPORT_EMAIL,
            name: email_templates_1.BRAND_NAME,
        };
        message.headers = options.headers;
        message.tags = options.tags;
        try {
            const response = await this.getClient().sendTransacEmail(message);
            const messageId = "messageId" in response ? String(response.messageId ?? "") : undefined;
            logger_1.default.info("Transactional email sent successfully.", {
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
        }
        catch (error) {
            logger_1.default.error("Transactional email delivery failed.", {
                provider: "brevo",
                subject: options.subject,
                recipients: recipients.map((recipient) => recipient.email),
                error: error instanceof Error ? error.message : String(error),
            });
            throw new Error("Failed to send transactional email.");
        }
    }
    async sendOtpEmail(email, otp, name) {
        const safeName = (0, email_templates_1.escapeEmailHtml)(name?.trim() || "there");
        const htmlContent = (0, email_templates_1.buildEmailLayout)({
            title: "Verify your email",
            previewText: `Your verification code is: ${otp}.`,
            eyebrow: "ACCOUNT VERIFICATION",
            bodyHtml: `
        ${(0, email_templates_1.emailParagraph)(`Hello ${safeName},`)}
        ${(0, email_templates_1.emailParagraph)("Use the verification code below to confirm your email address and continue setting up your account.")}
        ${(0, email_templates_1.emailOtpCode)(otp)}
        ${(0, email_templates_1.emailNotice)("This code expires in 10 minutes. For your security, do not share it with anyone.", "neutral")}
        ${(0, email_templates_1.emailParagraph)("If you did not request this code, you can safely ignore this email.", "font-size: 14px;")}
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
    async sendPasswordResetEmail(email, otp, name) {
        const safeName = (0, email_templates_1.escapeEmailHtml)(name?.trim() || "there");
        const htmlContent = (0, email_templates_1.buildEmailLayout)({
            title: "Reset your password",
            previewText: `Your password reset code is ${otp}.`,
            eyebrow: "SECURITY",
            bodyHtml: `
        ${(0, email_templates_1.emailParagraph)(`Hello ${safeName},`)}
        ${(0, email_templates_1.emailParagraph)("We received a request to reset your password. Use the code below to continue.")}
        ${(0, email_templates_1.emailOtpCode)(otp)}
        ${(0, email_templates_1.emailNotice)("This code expires in 10 minutes. If you did not request a password reset, no action is required.", "warning")}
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
    async sendWelcomeEmail(email, name) {
        const safeName = (0, email_templates_1.escapeEmailHtml)(name?.trim() || "there");
        const htmlContent = (0, email_templates_1.buildEmailLayout)({
            title: "Welcome to PayGrid",
            previewText: "Your registration is complete.",
            eyebrow: "ONBOARDING COMPLETE",
            bodyHtml: `
        ${(0, email_templates_1.emailParagraph)(`Hello ${safeName},`)}
        ${(0, email_templates_1.emailParagraph)("Your account setup is complete—welcome aboard! You can now access your dashboard to complete your kyc.")}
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
    async sendPaymentSuccessEmail(options) {
        const safeName = (0, email_templates_1.escapeEmailHtml)(options.name?.trim() || "there");
        const amount = formatMoney(options.amount, options.currency);
        const subject = "Payment confirmed | PayGrid";
        const htmlContent = (0, email_templates_1.buildEmailLayout)({
            title: "Payment received",
            previewText: "Your payment has been confirmed.",
            eyebrow: "PAYMENT UPDATE",
            bodyHtml: `
        ${(0, email_templates_1.emailParagraph)(`Hello ${safeName},`)}
        ${(0, email_templates_1.emailParagraph)("Your payment has been confirmed.")}
        ${(0, email_templates_1.emailDetails)([
                { label: "Amount", value: amount },
                { label: "Reference", value: options.reference },
            ])}
        ${(0, email_templates_1.emailNotice)("No further payment action is needed. Keep this reference for your records.", "success")}
      `,
        });
        return this.sendEmail({
            to: [{ email: options.email, name: options.name }],
            subject,
            htmlContent,
            textContent: `Hello ${options.name ?? "there"},\n\nYour payment has been confirmed. Amount: ${amount}. Reference: ${options.reference}.`,
            tags: ["payment-success"],
        });
    }
    async sendPaymentFailureEmail(options) {
        const safeName = (0, email_templates_1.escapeEmailHtml)(options.name?.trim() || "there");
        const amount = formatMoney(options.amount, options.currency);
        const failureReason = options.failureReason?.trim();
        const htmlContent = (0, email_templates_1.buildEmailLayout)({
            title: "We couldn’t confirm your payment",
            previewText: `Payment update for reference ${options.reference}.`,
            eyebrow: "PAYMENT ATTENTION REQUIRED",
            bodyHtml: `
        ${(0, email_templates_1.emailParagraph)(`Hello ${safeName},`)}
        ${(0, email_templates_1.emailParagraph)("We could not confirm your payment.")}
        ${(0, email_templates_1.emailDetails)([
                { label: "Amount", value: amount },
                { label: "Reference", value: options.reference },
                ...(failureReason ? [{ label: "Reason", value: failureReason }] : []),
            ])}
        ${(0, email_templates_1.emailNotice)("Please try again. If your account was debited, contact support and include the payment reference above.", "warning")}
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
exports.BrevoEmailService = BrevoEmailService;
exports.brevoEmailService = new BrevoEmailService();
