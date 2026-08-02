import { z } from "zod";
import {
  createNotification,
  deleteNotification,
  getNotification,
  updateNotification,
  type readAllNotifications,
  type readNotification,
  type restoreNotification,
} from "./notification.validation";

export type CreateNotificationBodyDto = z.infer<typeof createNotification.body>;

export type UpdateNotificationBodyDto = z.infer<typeof updateNotification.body>;

export type UpdateNotificationParamsDto = z.infer<typeof updateNotification.params>;

export type DeleteNotificationParamsDto = z.infer<typeof deleteNotification.params>;

export type GetNotificationParamsDto = z.infer<typeof getNotification.params>;

export type RestoreNotificationParamsDto = z.infer<typeof restoreNotification.params>;

export type ReadNotificationParamsDto = z.infer<
  typeof readNotification.params
>;

export type ReadAllNotificationsDto = z.infer<
  typeof readAllNotifications.query
>;