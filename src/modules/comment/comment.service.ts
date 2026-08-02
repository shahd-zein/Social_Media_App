import { Types, type HydratedDocument } from "mongoose";
import type { IComment, IPost, IUser } from "../../common/interfaces";
import {
  type CreateCommentBodyDto,
  type CreateCommentParamsDto,
  type CreateReplyOnCommentParamsDto,
  type ReactCommentBodyDto,
  type ReactCommentParamsDto,
  type UpdateCommentBodyDto,
  type UpdateCommentParamsDto,
} from "./comment.dto";
import {
  notificationService,
  redisService,
  s3Service,
  type NotificationService,
  type RedisService,
  type S3Service,
} from "../../common/service";
import {
  CommentRepository,
  UserRepository,
  PostRepository,
} from "../../DB/repository";
import {
  BadRequestException,
  NotFoundException,
} from "../../common/exceptions";
import { toObjectId } from "../../common/utils/objectid";
import { getAvailability } from "../../common/utils/post";

export class CommentService {
  private readonly userRepository: UserRepository;
  private readonly commentRepository: CommentRepository;
  private readonly postRepository: PostRepository;
  private readonly redis: RedisService;
  private readonly notification: NotificationService;
  private readonly s3: S3Service;
  constructor() {
    this.userRepository = new UserRepository();
    this.commentRepository = new CommentRepository();
    this.postRepository = new PostRepository();
    this.s3 = s3Service;

    this.redis = redisService;
this.notification = notificationService;
  }

  async createComment(
    { postId }: CreateCommentParamsDto,
    { content, files = [], tags }: CreateCommentBodyDto,
    user: HydratedDocument<IUser>,
  ): Promise<HydratedDocument<IComment>> {
    const post = await this.postRepository.findOne({
      filter: {
        _id: postId,
        $or: getAvailability(user),
      },
      projection: undefined,
      options: undefined,
    });
    if (!post) {
      throw new NotFoundException("Post not found or unavailable");
    }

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
    const folderId = post.folderId;
    let attachments: string[] = [];
    if (files?.length) {
      attachments = await this.s3.uploadAssets({
        files: files as Express.Multer.File[],
        path: `comment/${folderId}`,
      });
    }

    const comment = await this.commentRepository.createOne({
      data: {
        createdBy: user._id,
        content: content as string,
        attachments,
        folderId: post.folderId,
        postId: post._id,
        tags: mentions,
      },
    });
    if (!comment) {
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
          title: "comment mention",
          body: JSON.stringify({
            message: `${user.username} mentiond ypu in his comment`,
            postId: post._id,
            commentId: comment._id,
          }),
        },
      });
    }
    return comment.toJSON() as HydratedDocument<IComment>;
  }

  async replyOnComment(
    { postId, commentId }: CreateReplyOnCommentParamsDto,
    { content, files = [], tags }: CreateCommentBodyDto,
    user: HydratedDocument<IUser>,
  ): Promise<HydratedDocument<IComment>> {
    const comment = await this.commentRepository.findOne({
      filter: {
        _id: commentId,
        postId: postId,
      },

      projection: undefined,
      options: {
        populate: [
          {
            path: "postId",
            match: { $or: getAvailability(user) },
          },
        ],
      },
    });
    if (!comment?.postId) {
      throw new NotFoundException("Comment not found or unavailable");
    }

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
    const post = comment.postId as HydratedDocument<IPost>;
    const folderId = post.folderId;
    let attachments: string[] = [];
    if (files?.length) {
      attachments = await this.s3.uploadAssets({
        files: files as Express.Multer.File[],
        path: `comment/${folderId}`,
      });
    }

    const reply = await this.commentRepository.createOne({
      data: {
        createdBy: user._id,
        content: content as string,
        attachments,
        postId: post._id,
        folderId: post.folderId,
        commentId: comment._id,
        tags: mentions,
      },
    });
    if (!reply) {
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
          title: "comment mention",
          body: JSON.stringify({
            message: `${user.username} mentiond ypu in his comment`,
            postId: comment.postId,
            commentId: comment._id,
            replyId: reply._id,
          }),
        },
      });
    }
    return reply.toJSON() as HydratedDocument<IComment>;
  }

  async reactComment(
    { postId, commentId }: ReactCommentParamsDto,
    { react }: ReactCommentBodyDto,
    user: HydratedDocument<IUser>,
  ): Promise<IComment> {
    const comment = await this.commentRepository.findOne({
      filter: {
        _id: commentId,
        postId,
      },
      projection: undefined,
      options: {
        populate: [
          {
            path: "postId",
            match: {
              $or: getAvailability(user),
            },
          },
        ],
      },
    });

    if (!comment?.postId) {
      throw new NotFoundException("Comment not found");
    }

    const reacts = [...(comment.reacts ?? [])];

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

    const updatedComment = await this.commentRepository.findOneAndUpdate({
      filter: {
        _id: commentId,
      },
      update: {
        reacts,
      },
    });

    if (!updatedComment) {
      throw new BadRequestException("Fail to react on comment");
    }

    return updatedComment.toJSON();
  }

  async updateComment(
    { commentId }: UpdateCommentParamsDto,
    {
      content,
      removeFiles = [],
      removeTags = [],
      files = [],
      tags = [],
    }: UpdateCommentBodyDto,
    user: HydratedDocument<IUser>,
  ): Promise<IComment> {
    const comment = await this.commentRepository.findOne({
      filter: {
        _id: commentId,
        createdBy: user._id,
      },
      projection: undefined,
      options: { lean: true },
    });

    if (!comment) {
      throw new NotFoundException("Fail to find matching comment");
    }

    if (
      !comment.content &&
      !content &&
      !files.length &&
      comment.attachments?.length === removeFiles.length
    ) {
      throw new BadRequestException("we cannot leave empty comment");
    }

    const mentions: Types.ObjectId[] = [];
    const FCM_Tokens: string[] = [];

    if (tags.length) {
      const mentionedAccounts = await this.userRepository.find({
        filter: {
          _id: { $in: tags },
        },
        projection: undefined,
        options: { lean: true },
      });

      if (mentionedAccounts.length !== tags.length) {
        throw new NotFoundException(
          "Fail to find some or all mentioned accounts",
        );
      }

      for (const tag of tags) {
        mentions.push(toObjectId(tag));
        ((await this.redis.getFCMs(tag)) || []).forEach((token) =>
          FCM_Tokens.push(token),
        );
      }
    }

    let attachments: string[] = [];
    const folderId = (comment as any).folderId as string;

    if (files.length) {
      attachments = await this.s3.uploadAssets({
        files: files as Express.Multer.File[],
        path: `comment/${folderId}`,
      });
    }

    const updatedComment = await this.commentRepository.findOneAndUpdate({
      filter: {
        _id: commentId,
        createdBy: user._id,
      },
      update: {
        content: content || comment.content,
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
              $setDifference: ["$tags", removeTags.map((id) => toObjectId(id))],
            },
            mentions,
          ],
        },
        updatedBy: user._id,
      } as any,
    });

    if (!updatedComment) {
      throw new BadRequestException("Fail to update");
    }

    if (removeFiles.length) {
      await this.s3.deleteAssets({
        Keys: removeFiles.map((key) => ({ Key: key })),
      });
    }

    if (FCM_Tokens.length) {
      await this.notification.sendNotifications({
        tokens: FCM_Tokens,
        data: {
          title: "comment mention",
          body: JSON.stringify({
            message: `${user.username} mentioned you in a comment`,
            postId: comment.postId,
            commentId: updatedComment._id,
          }),
        },
      });
    }

    return updatedComment.toJSON();
  }

  async softDelete(
    commentId: string,
    user: HydratedDocument<IUser>,
  ): Promise<void> {
    const result = await this.commentRepository.updateOne({
      filter: {
        _id: commentId,
        createdBy: user._id,
      },
      update: {
        deletedAt: new Date(),
      },
    });

    if (!result.matchedCount) {
      throw new NotFoundException("Comment not found");
    }
  }

  async hardDelete(
    commentId: string,
    user: HydratedDocument<IUser>,
  ): Promise<void> {
    const comment = await this.commentRepository.findOne({
      filter: {
        _id: commentId,
        createdBy: user._id,
        paranoid: false,
      },
      projection: undefined,
      options: {},
    });

    if (!comment) {
      throw new NotFoundException("Comment not found");
    }

    if (comment.attachments?.length) {
      await this.s3.deleteAssets({
        Keys: comment.attachments.map((key) => ({
          Key: key,
        })),
      });
    }

    await this.commentRepository.deleteOne({
      filter: {
        _id: comment._id,
        force: true,
      },
    });
  }

  async restoreComment(
    commentId: string,
    user: HydratedDocument<IUser>,
  ): Promise<IComment> {
    const comment = await this.commentRepository.findOneAndUpdate({
      filter: {
        _id: commentId,
        createdBy: user._id,
        paranoid: false,
      },
      update: {
        restoredAt: new Date(),
      },
    });

    if (!comment) {
      throw new NotFoundException("Comment not found");
    }

    return comment.toJSON();
  }
}

export const commentService = new CommentService();
