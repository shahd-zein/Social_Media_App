import {
  Router,
  type Request,
  type Response,
  type NextFunction,
} from "express";
import authService from "./auth.service";
import { successResponse } from "../../common/response";
import * as validators from "./auth.validation";
import { validation } from "../../middleware";
import type { ILoginResponse } from "./auth.entity";
const router = Router();

router.post(
  "/login",
  validation(validators.login),
  async (
    req: Request,
    res: Response,
    next: NextFunction,
  ): Promise<Response> => {
    const data = await authService.login(
      req.body,
      `${req.protocol}://${req.host}`,
    );
    return successResponse<ILoginResponse>({ res, data });
  },
);

router.post(
  "/signup",
  validation(validators.signup),
  async (
    req: Request,
    res: Response,
    next: NextFunction,
  ): Promise<Response> => {
    const data = await authService.signup(req.body);
    return successResponse<any>({ res, status: 201, data });
  },
);

router.patch(
  "/confirm-email",
  validation(validators.confirmEmail),
  async (req, res, next) => {
    await authService.confirmEmail(req.body);

    return successResponse({ res });
  },
);

router.patch(
  "/resend-confirm-email",
  validation(validators.resendConfirmEmail),
  async (req, res, next) => {
    await authService.resendConfirmEmail(req.body);
    return successResponse({ res });
  },
);

router.post("/signup/gmail", async (req, res, next) => {
  console.log("BODY:", req.body);

  const { status, credentials } = await authService.signupWithGmail(
    req.body.idToken,
    `${req.protocol}://${req.host}`,
  );

  return successResponse({ res, status, data: { ...credentials } });
});



/* =========================
    FORGOT PASSWORD - REQUEST OTP
========================= */
router.post(
  "/forgot-password",
  validation(validators.requestForgotPassword),
  async (req, res, next) => {
    try {
      await authService.requestForgotPasswordOtp(req.body);
      return successResponse({ res });
    } catch (err) {
      return next(err);
    }
  },
);

/* =========================
    FORGOT PASSWORD - VERIFY OTP
========================= */
router.post(
  "/forgot-password/verify",
  validation(validators.verifyForgotPassword),
  async (req, res, next) => {
    try {
      await authService.verifyForgotPasswordOtp(req.body);
      return successResponse({ res });
    } catch (err) {
      return next(err);
    }
  },
);

/* =========================
    FORGOT PASSWORD - RESET
========================= */
router.post(
  "/forgot-password/reset",
  validation(validators.resetForgotPassword),
  async (req, res, next) => {
    try {
      await authService.resetForgotPasswordOtp(req.body);
      return successResponse({ res });
    } catch (err) {
      return next(err);
    }
  },
);




export default router;
