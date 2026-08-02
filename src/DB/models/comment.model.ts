import { model, Schema, Types } from "mongoose";
import type { IComment } from "../../common/interfaces";
import { ReactEnum } from "../../common/enums/react.enum";

const commentSchema = new Schema<IComment>(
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
      default: [],
    },

reacts: [
  {
    userId: {
      type: Types.ObjectId,
      ref: "User",
      required: true,
    },
    react: {
      type: String,
      enum: Object.values(ReactEnum),
      required: true,
    },
  },
], 

    tags: [
      {
        type: Types.ObjectId,
        ref: "User",
      },
    ],

    postId: {
      type: Types.ObjectId,
      ref: "Post",
      required: true,
    },

    commentId: {
      type: Types.ObjectId,
      ref: "Comment",
    },

    updatedBy: {
      type: Types.ObjectId,
      ref: "User",
    },

    createdBy: {
      type: Types.ObjectId,
      ref: "User",
      required: true,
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
    collection: "SOCIAL_APP_commentS",
  },
);


commentSchema.virtual("reply", {  
  localField: "_id",
  foreignField: "commentId",
  ref: "Comment",
  justOne: false,
});

commentSchema.pre(["find", "findOne", "countDocuments"], function () {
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

commentSchema.pre(["updateOne", "findOneAndUpdate"], function () {
  const update = this.getUpdate() as any;

  if (update.deletedAt) {
    this.setUpdate({
      ...update,
      restoredAt: null,
    });
  }

  if (update.restoredAt) {
    this.setUpdate({
      ...update,
      deletedAt: null,
    });

    this.setQuery({
      ...this.getQuery(),
      paranoid: false,
    });
  }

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

commentSchema.pre(["deleteOne", "findOneAndDelete"], function () {
  const query = this.getQuery();

  const isForce = query.force === true;

  delete query.force;

  if (isForce) {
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

commentSchema.pre("deleteMany", function () {
  const query = this.getQuery();

  const isForce = query.force === true;

  delete query.force;

  if (isForce) {
    this.setQuery(query);
  } else {
    this.setQuery({
      ...query,
      deletedAt: null,
    });
  }
}); 

export const commentModel =
  (model as any).comment || model<IComment>("comment", commentSchema);
commentModel.syncIndexes();
