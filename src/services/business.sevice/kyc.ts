import { handleKyc } from "../../helper/kora";
import { namesMatch } from "../../helper/nameMatch";
import { toTitleCase } from "../../helper/titleCase";
import { IIdentityInterface } from "../../interface/business.interface/kyc";
import { businessRepository } from "../../repositories/auth.repo/auth";
import { kycRepository } from "../../repositories/business.repo/kyc";
import { walletRepository } from "../../repositories/business.repo/wallet";
import logger from "../../utils/logger";

export const uploadKyc = async (request: IIdentityInterface) => {
  const firstname = await toTitleCase(request.firstname);
  const lastname = await toTitleCase(request.lastname);
  if (!request.businessId) throw new Error("Business id is required.");
  const business = await businessRepository.findById(request.businessId.toString());
  if (!business) throw new Error("Business account not found.");

  const kyc = {
    id: request.kyc.id,
    verification_consent: request.kyc.verification_consent,
    type: request.kyc.type,
  };

  const result = await handleKyc(kyc);
  const verified = result.status === true;
  if (!verified) throw new Error(result.message || `The ${request.kyc.type} could not be verified.`);
  
  // const kycNames = [result.data.first_name, result.data.last_name];
  // if (!namesMatch([firstname, lastname], kycNames)) throw new Error(`The names provided do not match the ${request.kyc.type} details.`);
  // if (!namesMatch(kycNames, [request.bank.account_name])) throw new Error(`The bank account name does not match the ${request.kyc.type} details.`);

  const payload: IIdentityInterface = {
    businessId: request.businessId,
    firstname,
    lastname,
    kyc: request.kyc,
    bank: request.bank,
  };

  await kycRepository.create(payload);

  await Promise.all([
    businessRepository.update(request.businessId, { isActivated: verified }),
    walletRepository.update(request.businessId, { kycStatus: verified })
  ]);
  
  logger.info("Kyc uploaded successfully");
  return "Kyc uploaded successfully";
};
