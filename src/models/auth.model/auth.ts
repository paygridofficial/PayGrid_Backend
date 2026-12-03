import { Schema, model } from "mongoose";
import { IBusinessRegistrationInterface } from "../../interface/auth.interface/auth";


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
  isActivated: {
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

businessSchema.pre("validate", function () {
  if (this.isVerified && !this.isActivated) {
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
