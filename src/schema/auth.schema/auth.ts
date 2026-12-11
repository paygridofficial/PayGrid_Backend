import z from "zod";

export const registerSchema = z.object({
  name: z.string().min(3, "First name must be at least 3 characters"),
  email: z.string().email("Enter a valid email"),
  address: z.string().min(10, "Address must be at least 10 characters"),
  phone_number: z.string().regex(/^0[789][01]\d{8}$/, "Enter a valid phone-number"),
  password: z.string()
    .min(8, "Password must be at least 8 characters")
    .regex(
      /^(?=.*[a-z])(?=.*[A-Z])(?=.*\d).{8,}$/,
      "Password must contain at least one uppercase letter, one lowercase letter, one number, and one special character"
    )
});

export const adminRegisterSchema = z.object({
  name: z.string().min(3, "First name must be at least 3 characters"),
  email: z.string().email("Enter a valid email"),
  password: z.string()
    .min(8, "Password must be at least 8 characters")
    .regex(
      /^(?=.*[a-z])(?=.*[A-Z])(?=.*\d).{8,}$/,
      "Password must contain at least one uppercase letter, one lowercase letter, one number, and one special character"
    )
});

export const resetPasswordSchema = z.object({
  email: z.string().email("Enter a valid email"),
  password: z.string()
    .min(8, "New password must be at least 8 characters")
    .regex(
      /^(?=.*[a-z])(?=.*[A-Z])(?=.*\d).{8,}$/,
      "Password must contain at least one uppercase letter, one lowercase letter, one number, and one special character"
    )
});

export const verifyOtpSchema = z.object({
  email: z.string().email("Enter a valid email"),
  otp: z.string().length(6, "OTP must be 6 characters long")
});

export const forgetPasswordSchema = z.object({
  email: z.string().email("Enter a valid email"),
});

export const updatePasswordSchema = z.object({
  currentPassword: z.string()
    .min(8, "Password must be at least 8 characters")
    .regex(
      /^(?=.*[a-z])(?=.*[A-Z])(?=.*\d).{8,}$/,
      "Password must contain at least one uppercase letter, one lowercase letter, one number, and one special character"
    ),
  newPassword: z.string()
    .min(8, "Password must be at least 8 characters")
    .regex(
      /^(?=.*[a-z])(?=.*[A-Z])(?=.*\d).{8,}$/,
      "Password must contain at least one uppercase letter, one lowercase letter, one number, and one special character"
    )
});

export const resendOtpSchema = z.object({
  email: z.string().email("Enter a valid email"),
});

export const loginSchema = z.object({
  email: z.string().email("Enter a valid email"),
  password: z.string().min(1, "Password is required"),
});

export const changePasswordSchema = z.object({
  businessId: z.string().min(1, "Business ID is required"),
  email: z.string().email("Enter a valid email"),
  oldPassword: z.string().min(1, "Current password is required"),
  newPassword: z.string()
    .min(8, "New password must be at least 8 characters")
    .regex(
      /^(?=.*[a-z])(?=.*[A-Z])(?=.*\d).{8,}$/,
      "Password must contain at least one uppercase letter, one lowercase letter, one number, and one special character"
    )
});

export const profilePictureSchema = z.object({
  url: z.string().trim().min(1, "Photo URL is required"),
  public_id: z.string().trim().min(1, "Photo public ID is required"),
});
