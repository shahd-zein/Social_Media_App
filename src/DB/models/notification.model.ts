import { model, Schema, Types } from "mongoose";
import { NotificationTypeEnum } from "../../common/enums";
import type { INotification } from "../../common/interfaces";

const notificationSchema = new Schema<INotification>(
  {
    title: {
      type: String,
      required: true,
      trim: true,
    },

    body: {
      type: String,
      required: true,
      trim: true,
    },

    type: {
      type: String,
      enum: Object.values(NotificationTypeEnum),
      required: true,
    },

    receiver: {
      type: Types.ObjectId,
      ref: "User",
      required: true,
    },

    createdBy: {
      type: Types.ObjectId,
      ref: "User",
      required: true,
    },

    updatedBy: {
      type: Types.ObjectId,
      ref: "User",
    },

    isRead: {
      type: Boolean,
      default: false,
    },

    readAt: Date,

    data: {
      type: Schema.Types.Mixed,
    },

    deletedAt: {
      type: Date,
      default: null,
    },

    restoredAt: {
      type: Date,
      default: null,
    },
  },
  {
    timestamps: true,
    strict: true,
    strictQuery: true,
    collection: "SOCIAL_APP_NOTIFICATIONS",
  },
);

export const NotificationModel =
  (model as any).Notification ||
  model<INotification>("Notification", notificationSchema);

NotificationModel.syncIndexes();