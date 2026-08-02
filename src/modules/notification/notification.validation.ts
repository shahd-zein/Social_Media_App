import { z } from "zod";
import { generalValidationFields } from "../../common/validation";

export const createNotification = {
  body: z.strictObject({
    title: z.string().trim().min(1),
    body: z.string().trim().min(1),
receiver: z
  .union([
    generalValidationFields.id,
    z.array(generalValidationFields.id),
  ])
  .optional(),
  }),
};


export const updateNotification = {
  params: z.strictObject({
    notificationId: generalValidationFields.id,
  }),
  body: z
    .strictObject({
      title: z.string().trim().min(1).optional(),
      body: z.string().trim().min(1).optional(),
    })
    .superRefine((args, ctx) => {
      if (!Object.values(args).length) {
        ctx.addIssue({
          code: "custom",
          message: "insert data to update",
        });
      }
    }),
};


export const getNotification = {
  params: z.strictObject({
    notificationId: generalValidationFields.id,
  }),
};


export const deleteNotification = {
  params: z.strictObject({
    notificationId: generalValidationFields.id,
  }),
};


export const restoreNotification = {
  params: z.strictObject({
    notificationId: generalValidationFields.id,
  }),
};


export const readNotification = {
  params: z.strictObject({
    notificationId: generalValidationFields.id,
  }),
};

export const readAllNotifications = {
  query: z.strictObject({}),
};