import {
  Router,
  type NextFunction,
  type Response,
  type Request,
} from "express";
import { successResponse } from "../../common/response";
import UserService from "./user.service";
import { authentication, authorization } from "../../middleware";
import { endpoint } from "./user.authorization";
import { tokenTypeEnum } from "../../common/enums/token.enum";
import {
  cloudFileUpload,
  fileFieldValidation,
} from "../../common/utils/multer";
import { StorageApproachEnum } from "../../common/enums";
const router = Router();

router.get(
  "/",
  authentication(),
  authorization(endpoint.profile),
  async (req: Request, res: Response, next: NextFunction) => {
    const data = await UserService.profile(req.user);
    return successResponse({ res, data });
  },
);

router.patch(
  "/profile-image",
  authentication(),
  async (req: Request, res: Response, next: NextFunction) => {
  console.log("BODY:", req.body);
    console.log("USER:", req.user);
    const data = await UserService.profileImage(req.body, req.user);
    console.log(req.body);
    return successResponse({ res, data });
  },
);

router.patch(
  "/profile-cover-images",
  authentication(),
  cloudFileUpload({
    validation: fileFieldValidation.image,

    storageApproach: StorageApproachEnum.DISK,
  }).array("attachments", 2),
  authorization(endpoint.profile),
  async (req: Request, res: Response, next: NextFunction) => {
    console.log("FILE IN ROUTE:", req.file);
    const data = await UserService.profileCoverImage(
      req.user,
      req.files as Express.Multer.File[],
    );
    return successResponse({ res, data });
  },
);

router.patch("/soft-delete", authentication(), async (req, res, next) => {
  await UserService.softDelete(req.user);

  return successResponse({
    res,
    message: "Account soft deleted successfully",
  });
});

router.delete("/hard-delete", authentication(), async (req, res, next) => {
  await UserService.hardDelete(req.user);

  return successResponse({
    res,
    message: "Account hard deleted successfully",
  });
});

router.post("/logout", authentication(), async (req, res, next) => {
  const status = await UserService.logout(
    req.body,
    req.user,
    req.decoded as { jti: string; iat: number; sub: string },
  );
  return successResponse({ res, status });
});

router.post(
  "/rotate-token",
  authentication(tokenTypeEnum.REFRESH),
  async (req, res, next) => {
    const credentials = await UserService.rotateToken(
      req.user,
      req.decoded as { jti: string; iat: number; sub: string },
      `${req.protocol}://${req.host}`,
    );

    return successResponse({ res, status: 201, data: { ...credentials } });
  },
);

export default router;
