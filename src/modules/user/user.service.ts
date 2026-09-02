import type { HydratedDocument, Types } from "mongoose";
import type { IChat, IUser } from "../../common/interfaces";
import { LogoutEnum } from "../../common/enums/token.enum";
import {
  redisService,
  s3Service,
  TokenService,
  type RedisService,
  type S3Service,
} from "../../common/service";
import {
  ACCESS_TOKEN_EXPIRES_IN,
  REFRESH_TOKEN_EXPIRES_IN,
} from "../../config/config";
import {
  BadRequestException,
  NotFoundException,
} from "../../common/exceptions";
import { UserModel } from "../../DB/models/user.model";
import { ChatEnum, StorageApproachEnum, UploadApproachEnum } from "../../common/enums";
import { ChatRepository, UserRepository } from "../../DB/repository";
import type { UpdateProfileBodyDto } from "./user.dto";

export class UserService {
  private readonly redis: RedisService;
  private readonly tokenService: TokenService;
  private readonly s3: S3Service;
  private readonly userRepository: UserRepository;
  private readonly chatRepository: ChatRepository;
  constructor() {
    this.redis = redisService;
    this.tokenService = new TokenService();
    this.s3 = s3Service;
    this.userRepository = new UserRepository();
    this.chatRepository = new ChatRepository();
  }

  async profileImage(
    {
      ContentType,
      Originalname,
    }: { ContentType: string; Originalname: string },
    user: HydratedDocument<IUser>,
  ): Promise<{ user: IUser; url: string }> {
    // const oldPic = user.profilePicture;
    const { url } = await this.s3.createPreSignedUploadLink({
      path: `Users/${user._id.toString()}/profile`,
      ContentType,
      Originalname,
    });
    //
    //
    // user.profilePicture = key as string;
    // await user.save();

    // if (oldPic) {
    //   await this.s3.deleteAsset({ Key: oldPic });
    // }

    return { user, url };
  }

  async profileCoverImage(
    user: HydratedDocument<IUser>,
    files: Express.Multer.File[],
  ) {
    const oldUrls = user.profileCoverPicture;
    const urls = await this.s3.uploadAssets({
      files,
      path: `Users/${user._id.toString()}/profile/Cover`,
      storageApproach: StorageApproachEnum.DISK,
      uploadApproach: UploadApproachEnum.LARGE,
    });
    user.profileCoverPicture = urls;
    await user.save();

    if (oldUrls?.length) {
      await this.s3.deleteAssets({
        Keys: oldUrls.map((ele) => {
          return { Key: ele };
        }),
      });
    }
    return user.toJSON();
  }

  async profile(
    user: HydratedDocument<IUser>,
  ): Promise<{ user: IUser; groups: HydratedDocument<IChat>[] }> {
    await user.populate([{ path: "friends" }]);
    const groups = await this.chatRepository.find({
      filter: { type:ChatEnum.ovm, participants: { $in: [user._id] } },
      projection: undefined,
      options: undefined,
    });
    return { user: user.toJSON(), groups };
  }

  async updateProfile(
    body: UpdateProfileBodyDto,
    user: HydratedDocument<IUser>,
  ): Promise<IUser> {
    const updatedUser = await this.userRepository.findOneAndUpdate({
      filter: {
        _id: user._id,
      },
      update: {
        ...body,
      },
    });

    if (!updatedUser) {
      throw new NotFoundException("User not found");
    }

    return updatedUser.toJSON();
  }

  async uploadProfileImage(
    file: Express.Multer.File,
    user: HydratedDocument<IUser>,
  ): Promise<IUser> {
    const image = await this.s3.uploadAsset({
      file,
      path: `User/${user._id}/Profile`,
    });

    const updatedUser = await this.userRepository.findOneAndUpdate({
      filter: {
        _id: user._id,
      },
      update: {
        profileImage: image,
      },
    });

    if (!updatedUser) {
      throw new NotFoundException("User not found");
    }

    return updatedUser.toJSON();
  }

  async uploadCoverImages(
    files: Express.Multer.File[],
    user: HydratedDocument<IUser>,
  ): Promise<IUser> {
    const images = await this.s3.uploadAssets({
      files,
      path: `User/${user._id}/Cover`,
    });

    const updatedUser = await this.userRepository.findOneAndUpdate({
      filter: {
        _id: user._id,
      },
      update: {
        $push: {
          coverImages: {
            $each: images,
          },
        },
      },
    });

    if (!updatedUser) {
      throw new NotFoundException("User not found");
    }

    return updatedUser.toJSON();
  }

  async softDelete(user: HydratedDocument<IUser>) {
    await UserModel.updateOne(
      { _id: user._id },
      {
        deletedAt: new Date(),
      },
    );

    return null;
  }

  async restore(userId: string): Promise<IUser> {
    const restored = await this.userRepository.findOneAndUpdate({
      filter: {
        _id: userId,
        paranoid: false,
      },
      update: {
        restoredAt: new Date(),
      },
    });

    if (!restored) {
      throw new NotFoundException("User not found");
    }

    return restored.toJSON();
  }

  async hardDelete(user: HydratedDocument<IUser>) {
    await UserModel.deleteOne({ _id: user._id, force: true });

    return null;
  }

  async logout(
    { flag }: { flag: LogoutEnum },
    user: HydratedDocument<IUser>,
    { jti, iat, sub }: { jti: string; iat: number; sub: string },
  ): Promise<number> {
    let status = 200;
    switch (flag) {
      case LogoutEnum.ALL:
        user.changeCredentialsTime = new Date();
        await user.save();

        await this.redis.deleteKey(
          await this.redis.keys(`${this.redis.baseRevokeTokenKey(sub)}*`),
        );
        break;

      default:
        await this.tokenService.createRevokeToken({
          userId: sub,
          jti,
          ttl: iat + REFRESH_TOKEN_EXPIRES_IN,
        });
        status = 201;
        break;
    }
    return status;
  }

  async rotateToken(
    user: HydratedDocument<IUser>,
    { sub, jti, iat }: { sub: string; jti: string; iat: number },
    issuer: string,
  ) {
    if ((iat + ACCESS_TOKEN_EXPIRES_IN) * 1000 >= Date.now() + 30000) {
      throw new BadRequestException("current access token still valid");
    }
    await this.tokenService.createRevokeToken({
      userId: sub,
      jti,
      ttl: iat + REFRESH_TOKEN_EXPIRES_IN,
    });
    return this.tokenService.createLoginCredentials(user, issuer);
  }

  async deleteProfile(user: HydratedDocument<IUser>) {
    const account = await this.userRepository.deleteOne({
      filter: { _id: user._id, force: true },
    });
    if (!account.deletedCount) {
      throw new NotFoundException("Invalid account");
    }
    await this.s3.deleteFolderByPrefix({
      prefix: `Users/${user._id.toString()}`,
    });
    return account;
  }

async addFriend(
  user: HydratedDocument<IUser>,
  friendId: Types.ObjectId,
) {
  if (user._id.equals(friendId)) {
    throw new BadRequestException("You cannot add yourself");
  }

  const friend = await this.userRepository.findOne({
    filter: { _id: friendId },
  });

  if (!friend) {
    throw new NotFoundException("Friend not found");
  }

  await this.userRepository.updateOne({
    filter: { _id: user._id },
    update: {
      $addToSet: {
        friends: friendId,
      },
    },
  });

  await this.userRepository.updateOne({
    filter: { _id: friendId },
    update: {
      $addToSet: {
        friends: user._id,
      },
    },
  });

  return { message: "Friend added successfully" };
}

  async removeFriend(user: HydratedDocument<IUser>, friendId: Types.ObjectId) {
    await this.userRepository.updateOne({
      filter: { _id: user._id },
      update: {
        $pull: {
          friends: friendId,
        },
      },
    });

    await this.userRepository.updateOne({
      filter: { _id: friendId },
      update: {
        $pull: {
          friends: user._id,
        },
      },
    });

    return { message: "Friend removed successfully" };
  }
}

export default new UserService();
