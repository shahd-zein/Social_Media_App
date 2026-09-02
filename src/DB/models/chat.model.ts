import { model, Schema, Types } from "mongoose";
import { ChatEnum } from "../../common/enums";
import type { IChat, IMessage } from "../../common/interfaces";
import { ReactEnum } from "../../common/enums/react.enum";


const messageSchema = new Schema<IMessage>({
      content: {
      type: String,
      required: function (this: any) {
        return !this.attachments?.length;
      },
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
    tags: [{ type: Types.ObjectId, ref: "User" }],
    createdBy: { type: Types.ObjectId, ref: "User", required: true },
    deletedAt: { type: Date, default: null },
    restoredAt: { type: Date, default: null },
},
  {
    timestamps: true,
    toObject: { virtuals: true },
    toJSON: { virtuals: true },
    strict: true,
    strictQuery: true,
  })



const chatSchema = new Schema<IChat>({
  participants: [{ type: Types.ObjectId, ref: "User", required: true }],
  createdBy: [{ type: Types.ObjectId, ref: "User", required: true }],
  type: {type:String, enum:ChatEnum, default:ChatEnum.ovo},

  messages: {type:[messageSchema], required:true},

  //OVM
  group:{type:String, required: function(this){
    return this.type == ChatEnum.ovm
  }},
  roomId: {type:String, required: function(this){
    return this.type == ChatEnum.ovm
  }},
    group_image:{type:String},


    deletedAt: { type: Date, default: null },
    restoredAt: { type: Date, default: null },
  },



  {
    timestamps: true,
    toObject: { virtuals: true },
    toJSON: { virtuals: true },
    strict: true,
    strictQuery: true,
    collection: "SOCIAL_APP_CHATS",
  },
);



chatSchema.pre(["find", "findOne", "countDocuments"], function () {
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

chatSchema.pre(["updateOne", "findOneAndUpdate"], function () {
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

chatSchema.pre(["deleteOne", "findOneAndDelete"], function () {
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

chatSchema.pre("deleteMany", function () {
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

export const chatModel =
  (model as any).chat || model<IChat>("chat", chatSchema);
chatModel.syncIndexes();
