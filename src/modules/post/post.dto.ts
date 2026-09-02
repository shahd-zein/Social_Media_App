import { z } from "zod";
import { createPost, type getPost, type reactOnPostGQL, type reactPost, type restorePost, type updatePost } from "./post.validation";

export type CreatePostBodyDto = z.infer<typeof createPost.body>;

export type ReactPostBodyDto = z.infer<typeof reactPost.body>;
export type ReactPostParamsDto = z.infer<typeof reactPost.params>;

export type UpdatePostBodyDto = z.infer<typeof updatePost.body>;
export type UpdatePostParamsDto = z.infer<typeof updatePost.params>;

export type RestorePostParamsDto = z.infer<typeof restorePost.params>;

export type GetPostParamsDto = z.infer<typeof getPost.params>;

export type ReactOnPostArgsLDto = z.infer<typeof reactOnPostGQL>;
