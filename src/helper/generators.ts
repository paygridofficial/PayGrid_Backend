import { randomBytes, randomInt } from "crypto";

export const generateOtp = async (): Promise<string> => {
  return randomInt(0, 1_000_000).toString().padStart(6, "0");
};

export const generateReference = async (): Promise<string> => {
  const alphaNumeric = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
  const bytes = randomBytes(12);
  let reference = "";

  for (const byte of bytes) {
    reference += alphaNumeric[byte % alphaNumeric.length];
  }

  return reference;
};

export const generateTrackingId = async (): Promise<string> => {
  const alphaNumeric = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
  const bytes = randomBytes(6);
  let reference = "";

  for (const byte of bytes) {
    reference += alphaNumeric[byte % alphaNumeric.length];
  }

  return `PG-${reference}`;
};
