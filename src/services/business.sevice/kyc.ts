import { handleBankResolve, handleKyc } from "../../helper/kora";
import { toTitleCase } from "../../helper/titleCase";
import { IKycInitializeRequest } from "../../interface/business.interface/kyc";
import { businessRepository } from "../../repositories/auth.repo/auth";
import { kycRepository } from "../../repositories/business.repo/kyc";
import { walletRepository } from "../../repositories/business.repo/wallet";
import logger from "../../utils/logger";

const statusError = (message: string, statusCode: number) =>
  Object.assign(new Error(message), { statusCode });

export const uploadKyc = async (request: {
  businessId: string;
  kyc: IKycInitializeRequest;
  bank: {
    bank_name: string;
    account_number: string;
    bank_code: string;
  };
}) => {
  if (!request.businessId) throw statusError("Business id is required.", 400);
  const business = await businessRepository.findById(request.businessId.toString());
  if (!business) throw statusError("Business account not found.", 404);

  const kycResult = await handleKyc({
    id: request.kyc.id,
    verification_consent: request.kyc.verification_consent,
    type: request.kyc.type,
  });
  if (kycResult.status !== true) {
    throw statusError(kycResult.message || `The ${request.kyc.type} could not be verified.`, 400);
  }
  if (!kycResult.data?.first_name || !kycResult.data?.last_name) {
    throw statusError(`The ${request.kyc.type} details did not include a name.`, 400);
  }

  const bankResult = await handleBankResolve({
    bank_code: request.bank.bank_code,
    account_number: request.bank.account_number,
  });
  if (bankResult.status !== true || !bankResult.data) {
    throw statusError(bankResult.message || "The bank account could not be verified.", 400);
  }

  const firstname = await toTitleCase(kycResult.data.first_name);
  const lastname = await toTitleCase(kycResult.data.last_name);

  const bank = {
    bank_name: bankResult.data.bank_name,
    bank_code: bankResult.data.bank_code,
    account_number: bankResult.data.account_number,
    account_name: bankResult.data.account_name,
  };

  const existing = await kycRepository.findByBusinessId(request.businessId);
  if (existing) {
    await kycRepository.updateByBusinessId(request.businessId, { firstname, lastname, bank });
  } else {
    await kycRepository.create({ businessId: request.businessId, firstname, lastname, bank });
  }

  const wallet = await walletRepository.updateByBusinessId(request.businessId, { kycStatus: true });
  if (!wallet) throw statusError("Wallet not found for this account.", 404);

  logger.info("Kyc uploaded successfully");
  return {
    message: "Kyc uploaded successfully",
    first_name: firstname,
    last_name: lastname,
    bank,
    wallet
  };
};

export const getBankName = async (request: {
  businessId: string;
  bank: {
    account_number: string;
    bank_code: string;
  };
}) => {
  if (!request.businessId) throw statusError("Business id is required.", 400);
  const business = await businessRepository.findById(request.businessId.toString());
  if (!business) throw statusError("Business account not found.", 404);

  const bankResult = await handleBankResolve({
    bank_code: request.bank.bank_code,
    account_number: request.bank.account_number,
  });
  
  if (bankResult.status !== true || !bankResult.data) {
    throw statusError(bankResult.message || "The bank account could not be verified.", 400);
  }

  const bank = {
    bank_name: bankResult.data.bank_name,
    bank_code: bankResult.data.bank_code,
    account_number: bankResult.data.account_number,
    account_name: bankResult.data.account_name,
  };

  logger.info("Bank details fetched successfully");
  return {
    message: "Bank details fetched successfully",
    bank
  };
};
