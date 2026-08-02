import { Types } from "mongoose";
import { StoryAttachmentTypeEnum } from "../enums";

export interface IStory {
    folderId: string;

  content?: string;

  attachments?: {
    url: string;
    type: StoryAttachmentTypeEnum;
  }[];

  views?: {
    userId: Types.ObjectId;
    viewedAt: Date;
  }[];

  expiresAt: Date;

  createdBy: Types.ObjectId;

  updatedBy?: Types.ObjectId;

  deletedAt?: Date;

  restoredAt?: Date;
}