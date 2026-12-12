import { randomInt } from "node:crypto";
import { Types } from "mongoose";
import { getCachedData, getCachedTtl, setCachedDataIfAbsent } from "../../config/redis";
import { businessRepository } from "../../repositories/auth.repo/auth";
import { IPaymentInitializationResponse } from "../../interface/business.interface/transaction";
import { ICreatePaymentLink, IPaymentLink } from "../../interface/business.interface/paymentLink";
import { transactionService } from "./transaction";

export const LINK_TTL_SECONDS = 30 * 60;

const LINK_BASE_URL = (process.env.FRONTEND_URL ?? "https://paygrid").replace(/\/+$/, "");
const MIN_TOTAL_PRICE = 2000;
const MAX_TOTAL_PRICE = 10_000_000;
const MAX_ATTEMPTS = 5;
const CODE_ALPHABET = "ABCDEFGHJKMNPQRSTUVWXYZ23456789";
const CODE_LENGTH = 10;
const REFERENCE_PATTERN = /^PG-[A-HJKMNP-Z2-9]{10}$/;

const linkError = (message: string, statusCode: number) =>
  Object.assign(new Error(message), { statusCode });

const linkKey = (reference: string) => `link:${reference}`;

const generateReference = (): string =>
  `PG-${Array.from({ length: CODE_LENGTH }, () => CODE_ALPHABET[randomInt(CODE_ALPHABET.length)]).join("")}`;

const slugify = (value: string): string =>
  value
    .normalize("NFKD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 60)
    .replace(/-+$/g, "") || "item";

const normalizeReference = (value: string): string => value.trim().toUpperCase();

class PaymentLinkService {
  async create(input: ICreatePaymentLink) {
    if (!Types.ObjectId.isValid(input.businessId)) throw linkError("Invalid business.", 400);
    const businessId = input.businessId.toString();

    const business = await businessRepository.findById(businessId);
    if (!business) throw linkError("Business account not found.", 404);

    const total = Number((input.item.quantity * input.item.unit_price).toFixed(2));
    if (input.total_price !== undefined && Math.abs(input.total_price - total) > 0.001) {
      throw linkError("Total price does not match the quantity and unit price.", 400);
    }
    if (total < MIN_TOTAL_PRICE || total > MAX_TOTAL_PRICE) {
      throw linkError("Total price must be between ₦2,000 and ₦10,000,000.", 400);
    }

    const link: IPaymentLink = { businessId, item: input.item, total_price: total, duration: input.duration };

    for (let attempt = 0; attempt < MAX_ATTEMPTS; attempt++) {
      const reference = generateReference();
      const saved = await setCachedDataIfAbsent(linkKey(reference), link, LINK_TTL_SECONDS);

      if (saved) {
        return {
          reference,
          url: `${LINK_BASE_URL}/${slugify(input.item.name)}?ref=${encodeURIComponent(reference)}`,
          expiresInSeconds: LINK_TTL_SECONDS,
        };
      }
    }

    throw linkError("Could not create the link. Please try again.", 500);
  }

  async get(rawReference: string) {
    const reference = normalizeReference(rawReference);
    if (!REFERENCE_PATTERN.test(reference)) throw linkError("Link expired or invalid.", 410);

    const link = (await getCachedData(linkKey(reference))) as IPaymentLink | null;
    if (!link) throw linkError("Link expired or invalid.", 410);

    const expiresInSeconds = await getCachedTtl(linkKey(reference));
    const business = await businessRepository.findById(link.businessId.toString());

    return {
      reference,
      link,
      businessName: business?.name ?? "Business",
      expiresInSeconds,
    };
  }

  async pay(rawReference: string, customer: { name: string; email: string, phone_number: string }): Promise<IPaymentInitializationResponse> {
    const { reference, link } = await this.get(rawReference);

    return transactionService.initializePayment({
      businessId: link.businessId.toString(),
      amount: link.total_price,
      currency: "NGN",
      client_name: customer.name,
      client_email: customer.email,
      client_phone: customer.phone_number,
      courrier_name: "",
      courrier_phone: "",
      reference,
      item: link.item,
      duration: link.duration
    });
  }
}

export const paymentLinkService = new PaymentLinkService();