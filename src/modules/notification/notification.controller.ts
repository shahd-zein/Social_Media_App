import {
  type NextFunction,
  type Request,
  type Response,
  Router,
} from "express";

import { successResponse } from "../../common/response";
import {
  paginationValidationSchema,
  type PaginateDto,
} from "../../common/validation";
import { authentication, validation } from "../../middleware";

import type {
  CreateNotificationBodyDto,
  GetNotificationParamsDto,
  UpdateNotificationBodyDto,
  UpdateNotificationParamsDto,
} from "./notification.dto";
import { notificationModuleService } from "./notification.service";
import * as validators from "./notification.validation";

const router = Router();

/* -------------------------------------------------------------------------- */
/*                            Create Notification                             */
/* -------------------------------------------------------------------------- */

router.post(
  "/",
  authentication(),
  validation(validators.createNotification),
  async (
    req: Request,
    res: Response,
    next: NextFunction,
  ): Promise<Response> => {
    const data = await notificationModuleService.createNotification(
      req.body as CreateNotificationBodyDto,
      req.user,
    );

    return successResponse({
      res,
      status: 201,
      data,
    });
  },
);

/* -------------------------------------------------------------------------- */
/*                           Get Notifications List                           */
/* -------------------------------------------------------------------------- */

router.get(
  "/",
  authentication(),
  validation(paginationValidationSchema),
  async (
    req: Request,
    res: Response,
    next: NextFunction,
  ): Promise<Response> => {
    const data = await notificationModuleService.notificationList(
      req.query as PaginateDto,
    );

    return successResponse({
      res,
      status: 200,
      data,
    });
  },
);

/* -------------------------------------------------------------------------- */
/*                         Mark All Notifications Read                        */
/* -------------------------------------------------------------------------- */

router.patch(
  "/read-all",
  authentication(),
  async (
    req: Request,
    res: Response,
    next: NextFunction,
  ): Promise<Response> => {
    await notificationModuleService.markAllAsRead(req.user);

    return successResponse({
      res,
      status: 200,
      data: null,
    });
  },
);

/* -------------------------------------------------------------------------- */
/*                         Get Notification By Id                             */
/* -------------------------------------------------------------------------- */

router.get(
  "/:notificationId",
  authentication(),
  validation(validators.getNotification),
  async (
    req: Request,
    res: Response,
    next: NextFunction,
  ): Promise<Response> => {
    const data = await notificationModuleService.getNotification(
      req.params as GetNotificationParamsDto,
    );

    return successResponse({
      res,
      status: 200,
      data,
    });
  },
);

/* -------------------------------------------------------------------------- */
/*                           Update Notification                              */
/* -------------------------------------------------------------------------- */

router.patch(
  "/:notificationId",
  authentication(),
  validation(validators.updateNotification),
  async (
    req: Request,
    res: Response,
    next: NextFunction,
  ): Promise<Response> => {
    const data = await notificationModuleService.updateNotification(
      req.params as UpdateNotificationParamsDto,
      req.body as UpdateNotificationBodyDto,
      req.user,
    );

    return successResponse({
      res,
      status: 200,
      data,
    });
  },
);

/* -------------------------------------------------------------------------- */
/*                          Mark Notification Read                            */
/* -------------------------------------------------------------------------- */

router.patch(
  "/:notificationId/read",
  authentication(),
  validation(validators.readNotification),
  async (
    req: Request,
    res: Response,
    next: NextFunction,
  ): Promise<Response> => {
    const notificationId = req.params.notificationId as string;
    const data = await notificationModuleService.markAsRead(
      notificationId,
      req.user,
    );

    return successResponse({
      res,
      status: 200,
      data,
    });
  },
);

/* -------------------------------------------------------------------------- */
/*                         Soft Delete Notification                           */
/* -------------------------------------------------------------------------- */

router.patch(
  "/:notificationId/soft-delete",
  authentication(),
  validation(validators.deleteNotification),
  async (
    req: Request,
    res: Response,
    next: NextFunction,
  ): Promise<Response> => {
    const notificationId = req.params.notificationId as string;
    await notificationModuleService.softDelete(notificationId);

    return successResponse({
      res,
      status: 200,
      data: null,
    });
  },
);

/* -------------------------------------------------------------------------- */
/*                          Restore Notification                              */
/* -------------------------------------------------------------------------- */

router.patch(
  "/:notificationId/restore",
  authentication(),
  validation(validators.restoreNotification),
  async (
    req: Request,
    res: Response,
    next: NextFunction,
  ): Promise<Response> => {
    const notificationId = req.params.notificationId as string;
    const data =
      await notificationModuleService.restoreNotification(notificationId);

    return successResponse({
      res,
      status: 200,
      data,
    });
  },
);

/* -------------------------------------------------------------------------- */
/*                         Hard Delete Notification                           */
/* -------------------------------------------------------------------------- */

router.delete(
  "/:notificationId/hard-delete",
  authentication(),
  validation(validators.deleteNotification),
  async (
    req: Request,
    res: Response,
    next: NextFunction,
  ): Promise<Response> => {
    await notificationModuleService.hardDelete(
      req.params.notificationId as string,
    );

    return successResponse({
      res,
      status: 200,
      data: null,
    });
  },
);

export default router;
