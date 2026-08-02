import { z } from "zod";
import { generalValidationFields } from "../../common/validation";

/* =========================
    RESEND CONFIRM EMAIL
========================= */
export const resendConfirmEmail = {
  body: z.strictObject({
    email: generalValidationFields.email,
  }),
};

/* =========================
    CONFIRM EMAIL
========================= */
export const confirmEmail = {
  body: resendConfirmEmail.body.extend({
    otp: generalValidationFields.otp,
  }),
};

/* =========================
    LOGIN
========================= */
export const login = {
  body: z.strictObject({
    email: generalValidationFields.email,
    password: generalValidationFields.password,
    FCM:z.string().optional()
  }),
};

/* =========================
    SIGNUP
========================= */
export const signup = {
  body: z
    .strictObject({
      firstName: generalValidationFields.firstName,
      lastName: generalValidationFields.lastName,
      email: generalValidationFields.email,
      password: generalValidationFields.password,
      confirmPassword: generalValidationFields.confirmPassword,
      phone: generalValidationFields.phone.optional(),
    })
    .refine((data) => data.password === data.confirmPassword, {
      message: "Passwords do not match",
      path: ["confirmPassword"],
    }),
};

/* =========================
    FORGOT PASSWORD - REQUEST OTP
========================= */
export const requestForgotPassword = {
  body: z.strictObject({
    email: generalValidationFields.email,
  }),
};

/* =========================
    FORGOT PASSWORD - VERIFY OTP
========================= */
export const verifyForgotPassword = {
  body: z.strictObject({
    email: generalValidationFields.email,
    otp: generalValidationFields.otp,
  }),
};

/* =========================
    RESET FORGOT PASSWORD
========================= */
export const resetForgotPassword = {
  body: z
    .strictObject({
      email: generalValidationFields.email,
      otp: generalValidationFields.otp,
      password: generalValidationFields.password,
      confirmPassword: generalValidationFields.confirmPassword,
    })
    .refine((data) => data.password === data.confirmPassword, {
      message: "Passwords do not match",
      path: ["confirmPassword"],
    }),
};