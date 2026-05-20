import { z } from "zod";
import {
  login,
  signup,
  confirmEmail,
  resendConfirmEmail,
  requestForgotPassword,
  verifyForgotPassword,
  resetForgotPassword,
} from "./auth.validation";

/* =========================
    AUTH DTOs
========================= */

export type LoginDto = z.infer<typeof login.body>;

export type SignUpDto = z.infer<typeof signup.body>;

export type ConfirmEmailDto = z.infer<typeof confirmEmail.body>;

export type ResendConfirmEmailDto = z.infer<
  typeof resendConfirmEmail.body
>;


export type RequestForgotPasswordDto = z.infer<
  typeof requestForgotPassword.body
>;

export type VerifyForgotPasswordDto = z.infer<
  typeof verifyForgotPassword.body
>;

export type ResetForgotPasswordDto = z.infer<
  typeof resetForgotPassword.body
>;