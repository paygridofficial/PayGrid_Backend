import { Schema, model } from "mongoose";
import { IBusinessRegistrationInterface } from "../../interface/auth.interface/auth";
import { walletRepository } from "../../repositories/business.repo/wallet";


const businessSchema = new Schema<IBusinessRegistrationInterface>({
  name: {
    type: String,
    required: true,
    trim: true,
    index: true
  },
  email: {
    type: String,
    unique: true,
    required: true,
    trim: true,
    lowercase: true
  },
  phone_number: {
    type: String,
    required: true,
    unique: true,
    trim: true,
    index: true
  },
  address: {
    type: String,
    trim: true,
    required: true
  },
  role: {
    type: String,
    required: true,
    default: "business",
    immutable: true,
    index: true
  },
  password: {
    type: String,
    default: null
  },
  image: {
    url: {
      type: String,
      default: null
    },
    public_id: {
      type: String,
      default: null
    }
  },
  isVerified: {
    type: Boolean,
    default: false,
    index: true
  },
}, {
  timestamps: true,
  versionKey: false
});

businessSchema.index({
  createdAt: 1,
});

businessSchema.pre("validate", async function () {
  if (this.isNew) return;

  const wallet = await walletRepository.findByBusinessId(this._id.toString());
  if (!wallet) throw new Error("Wallet not found for this account.");

  if (wallet.kycStatus && !this.isVerified) {
    this.invalidate(
      "isVerified",
      "A business account cannot complete kyc until email is verified."
    );
  }
});

const businessModel = model<IBusinessRegistrationInterface>('businesses', businessSchema);

export const ensureBusinessIndexes = async (): Promise<void> => {
  const indexes = await businessModel.collection.indexes();
  const legacyPhoneNumberIndex = indexes.find((index) => index.name === "phoneNumber_1");

  if (legacyPhoneNumberIndex) {
    await businessModel.collection.dropIndex("phoneNumber_1");
  }

  await businessModel.createIndexes();
};

export default businessModel;