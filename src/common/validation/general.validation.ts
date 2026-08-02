import { Types } from "mongoose";
import { z } from "zod";

export const generalValidationFields = {
  id:z.string().refine(value=>{return Types.ObjectId.isValid(value)} , "Invalid object ID"),
  email: z.email({
    error: "invalid email",
  }),

  password: z.string().regex(/^(?=.*[A-Z])(?=.*[a-z])(?=.*\d).{8,}$/, {
    error:
      "password must contain uppercase lowercase number and be at least 8 chars",
  }),

  phone: z.string().regex(/^01[0-9]{9}$/, {
    error: "phone must be Egyptian number starting with 01 and 11 digits long",
  }),
  otp: z.string().regex(/^\d{6}$/, {
    error: "OTP must be exactly 6 digits",
  }),
  firstName: z
    .string({ error: "firstName is required" })
    .min(2, { error: "min is 2 char" })
    .max(20, { error: "max is 20 char" }),

  lastName: z
    .string({ error: "lastName is required" })
    .min(2, { error: "min is 2 char" })
    .max(20, { error: "max is 20 char" }),

  username: z
    .string({ error: "username is mandatory" })
    .min(2, { error: "min is 2 char" })
    .max(20, { error: "max is 20 char" })
    .regex(/^\w+$/, { error: "invalid username" }),

  confirmPassword: z.string(),
  file: function (mimetype: string[]) {
    return z
      .strictObject({
        fieldname: z.string(),
        originalname: z.string(),
        encoding: z.string(),
        mimetype: z.enum(mimetype),
        buffer: z.any().optional(),
        path: z.any().optional(),
        size: z.number(),
      })
      .superRefine((args, ctx) => {
        if (!args.path && !args.buffer) {
          ctx.addIssue({
            code: "custom",
            path: ["buffer"],
            message: "buffer is required",
          });
        }
      });
  },
};


export const paginationValidationSchema = {
  query:z.strictObject({
    page:z.coerce.number().optional(),
    size:z.coerce.number().optional(),
    search:z.coerce.string().optional(),
  })
}

export type PaginateDto = z.infer<typeof paginationValidationSchema.query> 