import { z } from "zod";

export const createStorySchema = {
  body: z.object({
    content: z.string().optional(),

    attachments: z
      .array(z.string())
      .optional(),

    folderId: z.string(),
  }).superRefine((data, ctx) => {

    if (!data.content && !data.attachments?.length) {
      ctx.addIssue({
        code: "custom",
        message: "Story must have content or attachments",
      });
    }

  }),
};


export type CreateStoryBodyDto =
  z.infer<typeof createStorySchema.body>;