import { model, Schema, Types, type HydratedDocument } from "mongoose";
import { GenderEnum, ProviderEnum, RoleEnum } from "../../common/enums";
import type { IUser } from "../../common/interfaces";

import { generateEncryption, generateHash } from "../../common/utils/security";
type IUserDocument = IUser & {
  friends: Types.ObjectId[];
};

const userSchema = new Schema<IUserDocument>(
  {
    firstName: { type: String, required: true },
    lastName: { type: String, required: true },

    email: {
      type: String,
      required: true,
      unique: true,
    },

    password: {
      type: String,
      required: function (this: IUser) {
        return this.provider == ProviderEnum.SYSTEM;
      },
    },

    phone: { type: String },

    profilePicture: { type: String },

    profileCoverPicture: {
      type: [String],
    },

    friends: [
      {
        type: Types.ObjectId,
        ref: "user",
      },
    ],

    gender: {
      type: String ,
      enum: GenderEnum,
      default: GenderEnum.MALE,
    },

    role: {
      type: String,
      enum: Object.values(RoleEnum),
      default: RoleEnum.USER,
    },

    provider: {
      type: String,
      enum: ProviderEnum,
      default: ProviderEnum.SYSTEM,
    },

    changeCredentialsTime: { type: Date },

    DOB: { type: Date },

    confirmEmail: { type: Date },

    deletedAt: {
      type: Date,
      default: null,
    },

    restoredAt: {
      type: Date,
      default: null,
    },

    extra: {
      name: { type: String },
    },
  },
  {
    timestamps: true,

    toObject: {
      virtuals: true,
    },

    toJSON: {
      virtuals: true,
    },

    strict: true,
    strictQuery: true,

    collection: "SOCIAL_APP_USERS",
  },
);

userSchema
  .virtual("username")
  .set(function (this: HydratedDocument<IUserDocument>, value: string) {
    const [firstName, lastName] = value.split(" ") || [];

    this.firstName = firstName as string;
    this.lastName = lastName as string;
  })
  .get(function (this: HydratedDocument<IUserDocument>) {
    return `${this.firstName} ${this.lastName}`;
  });

userSchema.pre(["find", "findOne"], function () {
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

userSchema.pre(["updateOne", "findOneAndUpdate"], function () {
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

userSchema.pre(["deleteOne", "findOneAndDelete"], function () {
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

userSchema.pre<HydratedDocument<IUserDocument> & { wasNew: boolean }>(
  "save",
  async function (this: HydratedDocument<IUserDocument> & { wasNew: boolean }) {
    this.wasNew = this.isNew;

    if (this.isModified("password")) {
      this.password = await generateHash({
        plaintext: this.password,
      });
    }

    if (this.phone && this.isModified("phone")) {
      this.phone = await generateEncryption(this.phone);
    }
  },
);

export const UserModel = model<IUserDocument>("User", userSchema);
