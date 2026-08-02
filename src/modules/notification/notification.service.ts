import type { HydratedDocument } from "mongoose";
import type { IPaginate, INotification, IUser } from "../../common/interfaces";
import type {
  CreateNotificationBodyDto,
  GetNotificationParamsDto,
  UpdateNotificationBodyDto,
  UpdateNotificationParamsDto,
} from "./notification.dto";
import type { PaginateDto } from "../../common/validation";

import { NotificationRepository, UserRepository } from "../../DB/repository";

import {
  notificationService,
  redisService,
  type RedisService,
  type NotificationService,
} from "../../common/service";

import {
  BadRequestException,
  NotFoundException,
} from "../../common/exceptions";

import { NotificationTypeEnum } from "../../common/enums";

export class NotificationModuleService {
  private readonly notificationRepository: NotificationRepository;
  private readonly userRepository: UserRepository;
  private readonly redis: RedisService;
  private readonly notification: NotificationService;

  constructor() {
    this.notificationRepository = new NotificationRepository();
    this.userRepository = new UserRepository();

    this.redis = redisService;
    this.notification = notificationService;
  }
  async createNotification(
    { title, body, receiver }: CreateNotificationBodyDto,
    user: HydratedDocument<IUser>,
  ): Promise<INotification[]> {
    let receivers: string[] = [];

    if (!receiver) {
      const users = await this.userRepository.find({
        filter: {},
        projection: {
          _id: 1,
        },
        options: {},
      });

      receivers = users.map((user) => user._id.toString());
    } else if (Array.isArray(receiver)) {
      receivers = receiver;
    } else {
      const account = await this.userRepository.findOne({
        filter: {
          _id: receiver,
        },
        projection: undefined,
        options: {},
      });

      if (!account) {
        throw new NotFoundException("Fail to find matching account");
      }

      receivers = [receiver];
    }

    const notifications = await Promise.all(
      receivers.map(async (receiverId) => {
        const notification = await this.notificationRepository.createOne({
          data: {
            title,
            body,
            receiver: receiverId,
            createdBy: user._id,
            type: NotificationTypeEnum.ADMIN,
          },
        });

        if (!notification) {
          throw new BadRequestException("Fail to create notification");
        }

        return notification;
      }),
    );

    const tokens = (
      await Promise.all(
        receivers.map((receiverId) => this.redis.getFCMs(receiverId)),
      )
    ).flat();

    if (tokens.length) {
      await this.notification.sendNotifications({
        tokens,
        data: {
          title,
          body: JSON.stringify({
            message: body,
            notificationIds: notifications.map((notification) =>
              notification._id.toString(),
            ),
          }),
        },
      });
    }

    return notifications.map((notification) => notification.toJSON());
  }

  async notificationList({
    page,
    size,
    search,
  }: PaginateDto): Promise<IPaginate<INotification>> {
    return await this.notificationRepository.paginate({
      filter: {
        ...(search?.length
          ? {
              $or: [
                {
                  title: {
                    $regex: search,
                    $options: "i",
                  },
                },
                {
                  body: {
                    $regex: search,
                    $options: "i",
                  },
                },
              ],
            }
          : {}),
      },
      projection: undefined,
      options: {
        populate: [
          {
            path: "receiver",
            select: "firstName lastName username email profilePicture",
          },
          {
            path: "createdBy",
            select: "firstName lastName username email profilePicture",
          },
          {
            path: "updatedBy",
            select: "firstName lastName username email profilePicture",
          },
        ],
        sort: {
          createdAt: -1,
        },
      },
      page,
      size,
    });
  }

  async getNotification({
    notificationId,
  }: GetNotificationParamsDto): Promise<INotification> {
    const notification = await this.notificationRepository.findOne({
      filter: {
        _id: notificationId,
      },
      projection: undefined,
      options: {
        populate: [
          {
            path: "receiver",
            select: "firstName lastName username email profilePicture",
          },
          {
            path: "createdBy",
            select: "firstName lastName username email profilePicture",
          },
          {
            path: "updatedBy",
            select: "firstName lastName username email profilePicture",
          },
        ],
      },
    });

    if (!notification) {
      throw new NotFoundException("Notification not found");
    }

    return notification.toJSON();
  }

  async updateNotification(
    { notificationId }: UpdateNotificationParamsDto,
    { title, body }: UpdateNotificationBodyDto,
    user: HydratedDocument<IUser>,
  ): Promise<INotification> {
    const notification = await this.notificationRepository.findOneAndUpdate({
      filter: {
        _id: notificationId,
      },
      update: {
        ...(title && { title }),
        ...(body && { body }),
        updatedBy: user._id,
      },
    });

    if (!notification) {
      throw new BadRequestException("Fail to update notification");
    }

    return notification.toJSON();
  }

  async softDelete(notificationId: string): Promise<void> {
    const notification = await this.notificationRepository.findOneAndUpdate({
      filter: {
        _id: notificationId,
      },
      update: {
        deletedAt: new Date(),
      },
    });

    if (!notification) {
      throw new NotFoundException("Fail to find matching notification");
    }
  }

  async hardDelete(notificationId: string): Promise<void> {
    const notification = await this.notificationRepository.findOne({
      filter: {
        _id: notificationId,
        paranoid: false,
      },
      projection: undefined,
      options: {},
    });

    if (!notification) {
      throw new NotFoundException("Fail to find matching notification");
    }

    await this.notificationRepository.deleteOne({
      filter: {
        _id: notification._id,
        force: true,
      },
    });
  }

  async restoreNotification(notificationId: string): Promise<INotification> {
    const notification = await this.notificationRepository.findOneAndUpdate({
      filter: {
        _id: notificationId,
        paranoid: false,
      },
      update: {
        restoredAt: new Date(),
      },
    });

    if (!notification) {
      throw new NotFoundException("Notification not found");
    }

    return notification.toJSON();
  }

  async markAsRead(
    notificationId: string,
    user: HydratedDocument<IUser>,
  ): Promise<INotification> {
    const notification = await this.notificationRepository.findOneAndUpdate({
      filter: {
        _id: notificationId,
        receiver: user._id,
      },
      update: {
        isRead: true,
        readAt: new Date(),
      },
    });

    if (!notification) {
      throw new NotFoundException("Notification not found");
    }

    return notification.toJSON();
  }

  async markAllAsRead(user: HydratedDocument<IUser>): Promise<void> {
    await this.notificationRepository.updateMany({
      filter: {
        receiver: user._id,
        isRead: false,
      },
      update: {
        isRead: true,
        readAt: new Date(),
      },
    });
  }
}

export const notificationModuleService = new NotificationModuleService();
