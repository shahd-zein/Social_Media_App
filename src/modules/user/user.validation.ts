import { z } from "zod";
import { generalValidationFields } from "../../common/validation";
import { fileFieldValidation } from "../../common/utils/multer";

export const updateProfile = {
  body: z
    .strictObject({
      firstName: z.string().min(2).max(50).optional(),
      lastName: z.string().min(2).max(50).optional(),
      phone: generalValidationFields.phone.optional(),
      gender: z.coerce.number().optional(),
      DOB: z.coerce.date().optional(),
      bio: z.string().max(500).optional(),
    })
    .superRefine((args, ctx) => {
      if (!Object.keys(args).length) {
        ctx.addIssue({
          code: "custom",
          message: "Insert data to update",
        });
      }
    }),
};

export const updateProfileImage = {
  body: z.strictObject({
    file: generalValidationFields.file(fileFieldValidation.image),
  }),
};

export const updateCoverImages = {
  body: z.strictObject({
    files: z
      .array(generalValidationFields.file(fileFieldValidation.image))
      .min(1)
      .max(5),
  }),
};

export const removeCoverImages = {
  body: z.strictObject({
    coverImages: z.array(z.string()).min(1),
  }),
};

export const softDelete = {
  params: z.strictObject({
    userId: generalValidationFields.id,
  }),
};

export const restoreUser = {
  params: z.strictObject({
    userId: generalValidationFields.id,
  }),
};

export const hardDelete = {
  params: z.strictObject({
    userId: generalValidationFields.id,
  }),
};

export const profile = {
  params: z.strictObject({
    userId: generalValidationFields.id.optional(),
  }),
};

export const profileGQL = z.strictObject({
  search: z.string().min(2).optional()
})

