import type { Types } from "mongoose";
import type { IUser } from "./user.interface";
import type { IPost } from "./post.interface";
import type { IReact } from "./react.interface";

export interface IComment{
    content?:string,
    attachments?:string[]


    reacts?: IReact[];
    tags?:Types.ObjectId[] | IUser[],

    postId:Types.ObjectId | IPost,
    folderId: string;
    commentId:Types.ObjectId | IComment,
    createdBy:Types.ObjectId | IUser,
    updatedBy?:Types.ObjectId | IUser,

    CreatedAt:Date
    deletedAt?:Date
    restoredAt?:Date
    updatedAt?:Date
}