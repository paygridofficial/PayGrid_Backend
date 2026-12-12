import dotenv from 'dotenv';
import path from "path";

const projectRoot = path.resolve(__dirname, "../../../");
dotenv.config({ path: path.join(projectRoot, ".env") });

const parseNumber = (value: string | undefined, fallback: number): number => {
  if (!value) {
    return fallback;
  }

  const parsedValue = Number(value);
  return Number.isNaN(parsedValue) ? fallback : parsedValue;
};

const normalizeEnvValue = (value: string | undefined): string => {
  return value?.trim() ?? "";
};

const appSettings = {
  auth: {
    bcryptSaltRounds: process.env.BCRYPT_SALT,
    jwtKey: process.env.JWT_KEY
  },
  app: {
    port: parseNumber(process.env.PORT, 2020),
    nodeEnv: process.env.NODE_ENV ?? "development",
    baseUrl: process.env.APP_BASE_URL ?? "http://localhost:5173",
  },
  api: {
    baseUrl: normalizeEnvValue(process.env.API_BASE_URL)
      || normalizeEnvValue(process.env.API_BASE_URL)
      || "http://localhost:3000",
    redirectUrl: normalizeEnvValue(process.env.APP_BASE_URL)
      || normalizeEnvValue(process.env.APP_BASE_URL)
      || "http://localhost:3000"
  },
  redis: {
    redisHost: process.env.REDIS_URL ?? '',
    redisPort: parseNumber(process.env.REDIS_PORT, 6379),
    redisPassword: process.env.REDIS_PASSWORD ?? ''
  },
  cashedKey: {
    otp: process.env.BUSINESS_CACHED_OTP,
    id: process.env.BUSINESS_CACHED_ID,
    otpTTL: process.env.OTP_TTL,
    paymentLink: process.env.PAYMENT_LINK_KEY,
    paymentLinkTTL: new RegExp(process.env.PAYMENT_LINK_TTL!)
  },
  database: {
    databaseUrl: normalizeEnvValue(process.env.DB_URL)
  },
  brevo: {
    name: normalizeEnvValue(process.env.BREVO_SENDER_NAME) || "Skill Scale Up",
    email: normalizeEnvValue(process.env.BREVO_SENDER_EMAIL),
    apiKey: normalizeEnvValue(process.env.BREVO_API_KEY),
    supportEmail: normalizeEnvValue(process.env.SUPPORT_EMAIL),
  },
  kora: {
    secretKey: normalizeEnvValue(process.env.KORA_SECRET_KEY),
    checkoutUrl: normalizeEnvValue(process.env.KORA_CHECKOUT_URL),
    notificationUrl: normalizeEnvValue(process.env.KORA_WEBHOOK_URL),
    verifyUrl: normalizeEnvValue(process.env.KORA_VERIFY_URL),
    payoutUrl: normalizeEnvValue(process.env.KORA_PAYOUT_URL),
    verifyPayoutUrl: normalizeEnvValue(process.env.KORA_PAYOUT_VERIFY_URL),
    refundUrl: normalizeEnvValue(process.env.KORA_REFUND_URL),
    bvn: normalizeEnvValue(process.env.KORA_KYC_BVN_URL),
    nin: normalizeEnvValue(process.env.KORA_KYC_NIN_URL),
    service_charge: Number(process.env.SERVICE_CHARGE),
    payout_charge: (Number(process.env.PAYOUT_CHARGE) / 100),
    payoutNotificationUrl: normalizeEnvValue(process.env.KORA_PAYOUT_WEBHOOK_URL),
    bankResolve: normalizeEnvValue(process.env.KORA_BANK_RESOLVE_URL),
  },
  cloudinary: {
    cloudName: normalizeEnvValue(process.env.CLOUDINARY_CLOUD_NAME),
    apiKey: normalizeEnvValue(process.env.CLOUDINARY_API_KEY),
    apiSecret: normalizeEnvValue(process.env.CLOUDINARY_API_SECRET),
    profileFolder: normalizeEnvValue(process.env.CLOUDINARY_PROFILE_FOLDER) || "lms/profiles",
    logoUrl: process.env.LOGO_URL
  },
  dispute: {
    min: Number(process.env.MIN_RESPONSE_HOURS) * 24,
    max: Number(process.env.MAX_RESPONSE_HOURS) * 24
  },
};

export default appSettings;
