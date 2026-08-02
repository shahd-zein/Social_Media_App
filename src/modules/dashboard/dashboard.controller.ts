import { Router, Request, Response } from "express";
import { authentication, authorization } from "../../middleware";
import { successResponse } from "../../common/response";
import { dashboardService } from "./dashboard.service";
import { RoleEnum } from "../../common/enums";

const router = Router();

router.get(
  "/",
  authentication(),
  authorization([RoleEnum.ADMIN]),
  async (req: Request, res: Response) => {
    const data = await dashboardService.dashboard();

    return successResponse({
      res,
      status: 200,
      data,
    });
  },
);

export default router;