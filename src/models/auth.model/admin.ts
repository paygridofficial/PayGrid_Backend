import { Schema, model } from "mongoose";
import { IAdminRegistrationInterface } from "../../interface/auth.interface/auth";


const adminSchema = new Schema<IAdminRegistrationInterface>({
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
  role: {
    type: String,
    required: true,
    default: "admin",
    immutable: true,
    index: true
  },
  password: {
    type: String,
    default: null
  },
  isVerified: {
    type: Boolean,
    default: true,
    index: true
  },
}, {
  timestamps: true,
  versionKey: false
});

adminSchema.index({
  createdAt: 1,
});

const adminModel = model<IAdminRegistrationInterface>('admins', adminSchema);

export default adminModel;
