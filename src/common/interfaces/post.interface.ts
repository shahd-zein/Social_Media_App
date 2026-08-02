import type { Types } from "mongoose";
import type { IUser } from "./user.interface";
import type { AvailabilityEnum } from "../enums";

import type { IReact } from "./react.interface";
import type { IComment } from "./comment.interface";

export interface IPost {
  folderId: string;

  content?: string;
  attachments?: string[];

  reacts?: IReact[];

  tags?: Types.ObjectId[] | IUser[];

  comments?: Types.ObjectId[] | IComment[];

  availability: AvailabilityEnum;

  createdBy: Types.ObjectId | IUser;
  updatedBy?: Types.ObjectId | IUser;

  createdAt: Date;
  updatedAt?: Date;

  deletedAt?: Date | null;
  restoredAt?: Date | null;
}
