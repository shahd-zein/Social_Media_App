import type { Types } from "mongoose";
import type { IUser } from "./user.interface";
import type { AvailabilityEnum, ChatEnum } from "../enums";
import type { IReact } from "./react.interface";
import type { IComment } from "./comment.interface";

export interface IMessage{
  folderId: string;
  content?: string;
  attachments?: string[];

  reacts?: IReact[];

  tags?: Types.ObjectId[] | IUser[];

  comments?: Types.ObjectId[] | IComment[];

  availability: AvailabilityEnum;

    createdBy:Types.ObjectId | IUser;
    createdAt: Date;
  updatedAt?: Date;

  deletedAt?: Date | null;
  restoredAt?: Date | null;
}




export interface IChat {
  participants: Types.ObjectId[] | IUser[];
  folderId: string;
  messages: IMessage[]
  type: ChatEnum;

  //OVM
  group:string;
  group_image:string;
  roomId: string;

  createdBy: Types.ObjectId | IUser;
  updatedBy?: Types.ObjectId | IUser;

  createdAt: Date;
  updatedAt?: Date;

  deletedAt?: Date | null;
  restoredAt?: Date | null;
}
