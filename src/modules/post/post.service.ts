import { Types, type HydratedDocument, type PopulateOptions } from "mongoose";
import type { IPaginate, IPost, IUser } from "../../common/interfaces";
import {
  CreatePostBodyDto,
  type ReactPostParamsDto,
  type ReactPostBodyDto,
  type UpdatePostBodyDto,
  type UpdatePostParamsDto,
} from "./post.dto";
import {
  notificationService,
  redisService,
  s3Service,
  type NotificationService,
  type RedisService,
  type S3Service,
} from "../../common/service";
import { PostRepository, UserRepository } from "../../DB/repository";
import {
  BadRequestException,
  NotFoundException,
} from "../../common/exceptions";
import { randomUUID } from "node:crypto";
import { getAvailability } from "../../common/utils/post";
import type { PaginateDto } from "../../common/validation";
import { toObjectId } from "../../common/utils/objectid";
import { RealtimeGateway } from "../realtime";

export class PostService {
  private populate: PopulateOptions[] = [
    {
      path: "createdBy",
    },
    {
      path: "updatedBy",
    },
    {
      path: "comments",
      populate: [
        {
          path: "reply",
          populate: [{ path: "reply" }],
        },
      ],
    },
  ];
  private readonly userRepository: UserRepository;
  private readonly postRepository: PostRepository;
  private readonly redis: RedisService;
  private readonly notification: NotificationService;
  private readonly s3: S3Service;
  private realTime: RealtimeGateway;
  constructor() {
    this.realTime = new RealtimeGateway;
    this.userRepository = new UserRepository();
    this.postRepository = new PostRepository();
    this.s3 = s3Service;
    this.redis = redisService;
    this.notification = notificationService;
  }

  async postList(
    { page, size, search }: PaginateDto,
    user: HydratedDocument<IUser>,
  ): Promise<IPaginate<IPost>> {
    const posts = await this.postRepository.paginate({
      filter: {
        $or: getAvailability(user),
        ...(search?.length
          ? { content: { $regex: search, $options: "i" } }
          : {}),
      },
      projection: undefined,
      options: {
        populate: this.populate,
      },
      page,
      size,
    });

    return posts;
  }

  async createPost(
    { availability, content, files = [], tags }: CreatePostBodyDto,
    user: HydratedDocument<IUser>,
  ): Promise<IPost> {
    const mentions: Types.ObjectId[] = [];
    const FCM_Tokens: string[] = [];

    if (tags?.length) {
      const mentionedAccounts = await this.userRepository.find({
        filter: {
          _id: { $in: tags },
        },
        projection: undefined,
        options: {},
      });

      if (mentionedAccounts.length != tags.length) {
        throw new NotFoundException(
          "Fail to find some or all mentioned accounts",
        );
      }

      for (const tag of tags) {
        mentions.push(toObjectId(tag));

        ((await this.redis.getFCMs(tag)) || []).map((token) =>
          FCM_Tokens.push(token),
        );
      }
    }

    const folderId = randomUUID();

    let attachments: string[] = [];

    if (files?.length) {
      attachments = await this.s3.uploadAssets({
        files: files as Express.Multer.File[],
        path: `Post/${folderId}`,
      });
    }

    const post = await this.postRepository.createOne({
      data: {
        createdBy: user._id,
        content: content as string,
        attachments,
        folderId,
        availability,
        tags: mentions,
      },
    });

    if (!post) {
      if (attachments.length) {
        await this.s3.deleteAssets({
          Keys: attachments.map((ele) => {
            return { Key: ele };
          }),
        });
      }

      throw new BadRequestException("Fail");
    }

    if (FCM_Tokens.length) {
      await this.notification.sendNotifications({
        tokens: FCM_Tokens,
        data: {
          title: "Post mention",
          body: JSON.stringify({
            message: `${user.username} mentiond ypu in his post`,
            postId: post._id,
          }),
        },
      });
    }

    return post.toJSON();
  }

  async updatePost(
    { postId }: UpdatePostParamsDto,
    {
      content,
      removeFiles = [],
      removeTags = [],
      files = [],
      tags = [],
      availability,
    }: UpdatePostBodyDto,
    user: HydratedDocument<IUser>,
  ): Promise<IPost> {
    const post = await this.postRepository.findOne({
      filter: {
        _id: postId,
        createdBy: user._id,
      },
      options: { lean: true },
    });

    if (!post) {
      throw new NotFoundException("Fail to find matching post");
    }

    if (
      !post.content &&
      !content &&
      !files?.length &&
      post.attachments?.length == removeFiles?.length
    ) {
      throw new BadRequestException("we connot leave empty post ");
    }

    const mentions: Types.ObjectId[] = [];
    const FCM_Tokens: string[] = [];

    if (tags?.length) {
      const mentionedAccounts = await this.userRepository.find({
        filter: {
          _id: { $in: tags },
        },
        projection: undefined,
        options: { lean: true },
      });

      if (mentionedAccounts.length != tags.length) {
        throw new NotFoundException(
          "Fail to find some or all mentioned accounts",
        );
      }

      for (const tag of tags) {
        mentions.push(Types.ObjectId.createFromHexString(tag));

        ((await this.redis.getFCMs(tag)) || []).map((token) =>
          FCM_Tokens.push(token),
        );
      }
    }

    let attachments: string[] = [];

    if (files?.length) {
      attachments = await this.s3.uploadAssets({
        files: files as Express.Multer.File[],
        path: `Post/${post.folderId}`,
      });
    }

    const updatePost = await this.postRepository.findOneAndUpdate({
      filter: {
        _id: postId,
        createdBy: user._id,
      },
      update: {
        content: content || post.content,
        attachments: {
          $setUnion: [
            {
              $setDifference: ["$attachments", removeFiles],
            },
            attachments,
          ],
        },
        tags: {
          $setUnion: [
            {
              $setDifference: [
                "$tags",
                removeTags.map((ele) => {
                  return toObjectId(ele);
                }),
              ],
            },
            mentions,
          ],
        },
        availability: Number(availability || post.availability),
        updatedBy: user._id,
      },
    });

    if (!updatePost) {
      throw new BadRequestException("Fail to update");
    }

    if (removeFiles.length) {
      await this.s3.deleteAssets({
        Keys: removeFiles.map((ele) => {
          return { Key: ele };
        }),
      });
    }

    if (FCM_Tokens.length) {
      await this.notification.sendNotifications({
        tokens: FCM_Tokens,
        data: {
          title: "Post mention",
          body: JSON.stringify({
            message: `${user.username} mentiond ypu in his post`,
            postId: updatePost._id,
          }),
        },
      });
    }

    return updatePost.toJSON();
  }

  async reactPost(
    { postId }: ReactPostParamsDto,
    { react }: ReactPostBodyDto,
    user: HydratedDocument<IUser>,
  ): Promise<IPost> {
    const post = await this.postRepository.findOneAndUpdate({
      filter: {
        _id: postId,
        $or: getAvailability(user),
      },
      update: {
        ...(Number(react) > 0
          ? { $addToSet: { likes: user._id } }
          : { $pull: { likes: user._id } }),
      },
      populate: this.populate,
    });

    if (!post) {
      throw new NotFoundException("Fail to find matching post");
    }

    const reacts = [...(post.reacts ?? [])];

    const index = reacts.findIndex(
      (item) => item.userId.toString() === user._id.toString(),
    );

    const currentReact = reacts[index];

    if (!currentReact) {
      reacts.push({
        userId: user._id,
        react,
      } as any);
    } else {
      if (currentReact.react === react) {
        reacts.splice(index, 1);
      } else {
        currentReact.react = react;
      }
    }

    const updatedPost = await this.postRepository.findOneAndUpdate({
      filter: {
        _id: postId,
      },
      update: {
        reacts,
      },
    });

    if (!updatedPost) {
      throw new BadRequestException("Fail to react on post");
    }
      const owner = post.createdBy as HydratedDocument<IUser>;
    const socketIds = await this.redis.getSocket(owner._id);
    if (socketIds.length && Number(react) || 0 > 0) {
      this.realTime.getIo().to(socketIds).emit("likePost", {postId, react, userId:user._id})
    }
    return updatedPost.toJSON();
  }

  async softDelete(
    postId: string,
    user: HydratedDocument<IUser>,
  ): Promise<void> {
    const post = await this.postRepository.findOneAndUpdate({
      filter: {
        _id: postId,
        createdBy: user._id,
      },
      update: {
        deletedAt: new Date(),
      },
    });

    if (!post) {
      throw new NotFoundException("Fail to find matching post");
    }
  }

  async hardDelete(
    postId: string,
    user: HydratedDocument<IUser>,
  ): Promise<void> {
    const post = await this.postRepository.findOne({
      filter: {
        _id: postId,
        createdBy: user._id,
        paranoid: false,
      }
    });

    if (!post) {
      throw new NotFoundException("Fail to find matching post");
    }

    await this.postRepository.deleteOne({
      filter: {
        _id: post._id,
        force: true,
      },
    });

    await this.s3.deleteFolderByPrefix({
      prefix: `Post/${post.folderId}`,
    });
  }

  async restorePost(
    postId: string,
    user: HydratedDocument<IUser>,
  ): Promise<IPost> {
    const post = await this.postRepository.findOneAndUpdate({
      filter: {
        _id: postId,
        createdBy: user._id,
        paranoid: false,
      },
      update: {
        restoredAt: new Date(),
      },
    });

    if (!post) {
      throw new NotFoundException("Post not found");
    }

    return post.toJSON();
  }

  async getPost(postId: string, user: HydratedDocument<IUser>): Promise<IPost> {
    const post = await this.postRepository.findOne({
      filter: {
        _id: postId,
        $or: getAvailability(user),
      },
      options: {
        populate: [
          {
            path: "createdBy",
          },
          {
            path: "updatedBy",
          },
          {
            path: "tags",
          },
          {
            path: "comments",
            populate: [
              {
                path: "createdBy",
              },
              {
                path: "tags",
              },
              {
                path: "reply",
                populate: [
                  {
                    path: "createdBy",
                  },
                  {
                    path: "tags",
                  },
                ],
              },
            ],
          },
        ],
      },
    });

    if (!post) {
      throw new NotFoundException("Post not found");
    }

    return post.toJSON();
  }
}

export const postService = new PostService();
