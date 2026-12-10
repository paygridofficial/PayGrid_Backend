import bcrypt from "bcryptjs";
import appSettings from "../../config/environment";

export const hashPassword = async (password: string): Promise<string> => {
  return bcrypt.hash(password, Number(appSettings.auth.bcryptSaltRounds));
};

export const comparePassword = async (password: string, passwordHash: string): Promise<boolean> => {
  return bcrypt.compare(password, passwordHash);
};
