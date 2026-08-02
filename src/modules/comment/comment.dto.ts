import { z } from "zod";
import {
  createComment,
  replyOnComment,
  updateComment,
  type reactComment,
  type restoreComment,
} from "./comment.validation";


export type CreateCommentBodyDto = z.infer<typeof createComment.body>;
export type CreateCommentParamsDto = z.infer<typeof createComment.params>;

export type CreateReplyOnCommentParamsDto = z.infer<typeof replyOnComment.params>;

export type ReactCommentParamsDto = z.infer<typeof reactComment.params>;
export type ReactCommentBodyDto = z.infer<typeof reactComment.body>;

export type UpdateCommentBodyDto = z.infer<typeof updateComment.body>;
export type UpdateCommentParamsDto = z.infer<typeof updateComment.params>;

export type RestoreCommentParamsDto = z.infer<typeof restoreComment.params>;


