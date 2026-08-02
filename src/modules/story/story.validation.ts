import { z } from "zod";

export const createStory = {
  body: z.object({
    content: z.string().optional(),
  }),
};