import { model, Schema, Types } from "mongoose";
import type { IStory } from "../../common/interfaces";

const storySchema = new Schema<IStory>(
  {
    folderId: {
      type: String,
      required: true,
    },

    content: {
      type: String,
      required: function (this: any) {
        return !this.attachments?.length;
      },
    },

    attachments: {
      type: [String],
    },

    views: [
      {
        userId: {
          type: Types.ObjectId,
          ref: "User",
          required: true,
        },

        viewedAt: {
          type: Date,
          default: Date.now,
        },
      },
    ],

    expiresAt: {
      type: Date,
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
    toObject: { virtuals: true },
    toJSON: { virtuals: true },
    strict: true,
    strictQuery: true,
    collection: "SOCIAL_APP_STORIES",
  },
);


// 24 hours auto delete
storySchema.index(
  {
    expiresAt: 1,
  },
  {
    expireAfterSeconds: 0,
  },
);


storySchema.pre(["find", "findOne", "countDocuments"], function () {
  const query = this.getQuery();

  const includeDeleted = query.paranoid === false;

  delete query.paranoid;

  if (includeDeleted) {
    this.setQuery({
      ...query,
    });
  } else {
    this.setQuery({
      ...query,
      deletedAt: null,
    });
  }
});


export const StoryModel =
  (model as any).Story || model<IStory>("Story", storySchema);


StoryModel.syncIndexes();