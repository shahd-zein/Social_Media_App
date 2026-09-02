import {
  Router,
  type NextFunction,
  type Response,
  type Request,
} from "express";
import { Types } from "mongoose";
import { successResponse } from "../../common/response";
import userService from "./user.service";
import { authentication, authorization, validation } from "../../middleware";
import { endpoint } from "./user.authorization";
import { tokenTypeEnum } from "../../common/enums/token.enum";
import {
  cloudFileUpload,
  fileFieldValidation,
} from "../../common/utils/multer";
import { StorageApproachEnum } from "../../common/enums";
import type { RestoreUserParamsDto, UpdateProfileBodyDto } from "./user.dto";
import * as validators from "./user.validation";
import type { IUser } from "../../common/interfaces";
import { chatRouter } from "../chat";
const router = Router();
router.use("/:userId/chat", chatRouter);

router.get(
  "/",
  authentication(),
  authorization(endpoint.profile),
  async (req: Request, res: Response, next: NextFunction) => {
    const data = await userService.profile(req.user);
    return successResponse({ res, data });
  },
);

router.patch(
  "/profile",
  authentication(),
  validation(validators.updateProfile),
  async (req: Request, res: Response): Promise<Response> => {
    const data = await userService.updateProfile(
      req.body as UpdateProfileBodyDto,
      req.user,
    );

    return successResponse<IUser>({
      res,
      status: 200,
      data,
    });
  },
);

router.patch(
  "/profile-image",
  authentication(),
  cloudFileUpload({
    validation: fileFieldValidation.image,
  }).single("image"),
  validation(validators.updateProfileImage),
  async (req: Request, res: Response): Promise<Response> => {
    const data = await userService.uploadProfileImage(req.file!, req.user);

    return successResponse<IUser>({
      res,
      status: 200,
      data,
    });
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
    const data = await userService.profileCoverImage(
      req.user,
      req.files as Express.Multer.File[],
    );
    return successResponse({ res, data });
  },
);

router.patch("/soft-delete", authentication(), async (req, res, next) => {
  await userService.softDelete(req.user);

  return successResponse({
    res,
    message: "Account soft deleted successfully",
  });
});

router.delete(
  "/",
  authentication(),
  async (req: Request, res: Response, next: NextFunction) => {
    const data = await userService.deleteProfile(req.user);
    return successResponse({ res, data });
  },
);

router.delete("/hard-delete", authentication(), async (req, res, next) => {
  await userService.hardDelete(req.user);

  return successResponse({
    res,
    message: "Account hard deleted successfully",
  });
});

router.patch(
  "/restore/:userId",
  authentication(),
  validation(validators.restoreUser),
  async (req: Request, res: Response): Promise<Response> => {
    const data = await userService.restore(
      (req.params as RestoreUserParamsDto).userId,
    );

    return successResponse<IUser>({
      res,
      status: 200,
      data,
    });
  },
);

router.post("/logout", authentication(), async (req, res, next) => {
  const status = await userService.logout(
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
    const credentials = await userService.rotateToken(
      req.user,
      req.decoded as { jti: string; iat: number; sub: string },
      `${req.protocol}://${req.host}`,
    );
    return successResponse({ res, status: 201, data: { ...credentials } });
  },
);






    router.patch(
      "/friend/:friendId",
      authentication(),
      async (req: Request, res: Response) => {
        const friendId = new Types.ObjectId(
          (req.params as { friendId: string }).friendId,
        );
        const data = await userService.addFriend(req.user, friendId);

        return successResponse({
          res,
          data,
        });
      },
    );

    router.delete(
      "/friend/:friendId",
      authentication(),
      async (req: Request, res: Response) => {
        const friendId = new Types.ObjectId(
          (req.params as { friendId: string }).friendId,
        );
        const data = await userService.removeFriend(req.user, friendId);

        return successResponse({
          res,
          data,
        });
      },
    );

export default router;
