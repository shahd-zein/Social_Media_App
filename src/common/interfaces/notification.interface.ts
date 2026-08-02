import type { Types } from "mongoose";
import type { IUser } from "./user.interface";

import type { NotificationTypeEnum } from "../enums";

export interface INotification {
  title: string;

  body: string;

  type: NotificationTypeEnum;

receiver?: Types.ObjectId | IUser | Types.ObjectId[] | IUser[];

  createdBy: Types.ObjectId | IUser;
  updatedBy?: Types.ObjectId | IUser;

  isRead: boolean;

  readAt?: Date;

  data?: Record<string, any>;

  createdAt: Date;
  updatedAt?: Date;

  deletedAt?: Date | null;
  restoredAt?: Date | null;
}