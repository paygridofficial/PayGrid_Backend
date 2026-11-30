import bcryptjs from "bcryptjs";
import appSettings from "../../config/environment";
import { generateOtp } from "../../helper/generators";
import { IBusinessRegistrationInterface } from "../../interface/business.interface/registration";
import businessModel from "../../models/business.model/registration";
import { businessRepository } from "../../repositories/business";

export const registerStudent = async (request: IBusinessRegistrationInterface) => {
  const normalizedEmail = request.email.trim().toLowerCase();
  const normalizedPhone = request.phone_number.startsWith('0') ? `+234${request.phone_number.slice(1)}` : request.phone_number;
  const existingBusiness = await businessModel.findOne({ email: normalizedEmail });
  if (existingBusiness && existingBusiness.isVerified) throw new Error("Business with this email already exists.");
  const cacheKey = `${appSettings.cashedKey}${normalizedEmail}`;
  const otp = await generateOtp();

  const hashPassword = async (password: string): Promise<string> => {
    const saltRounds = await bcryptjs.genSalt(10);
    const hashed = await bcryptjs.hash(password, saltRounds);
    return hashed;
  };

  const payload = {
    name: request.name,
    email: normalizedEmail,
    phone_number: normalizedPhone,
    password: await hashPassword(request.password),
    address: request.address
  };

  const business = await businessRepository.create(payload)

  await redisClient.setCachedDataWithExpiry(cacheKey, otp, 600);
  await brevoEmailService.sendOtpEmail(request.email, otp, `${request.first_name} ${request.last_name}`);
  await redisClient.setCachedDataWithExpiry(cacheKey, otp, 600);
  logger.info(`OTP email sent successfully to ${request.email}`);

  const existingApplication = await programApplicationRepository.findByProgramAndEmail(
    program.id,
    normalizedEmail,
  );

  return {
    student,
    hasMadePayment: existingApplication?.status === "accepted",
  } satisfies IStudentRegistrationResponse;
};
