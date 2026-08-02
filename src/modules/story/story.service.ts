import { Types, type HydratedDocument } from "mongoose";
import { randomUUID } from "node:crypto";
import type { IStory, IUser } from "../../common/interfaces";
import type { CreateStoryBodyDto } from "./story.dto";
import { StoryRepository } from "../../DB/repository";
import { s3Service, type S3Service } from "../../common/service";
import {
  BadRequestException,
  NotFoundException,
} from "../../common/exceptions";

export class StoryService {
  private readonly storyRepository: StoryRepository;
  private readonly s3: S3Service;

  constructor() {
    this.storyRepository = new StoryRepository();
    this.s3 = s3Service;
  }

  async createStory(
    {
      content,
      files = [],
    }: CreateStoryBodyDto & { files?: Express.Multer.File[] },
    user: HydratedDocument<IUser>,
  ): Promise<IStory> {
    const folderId = randomUUID();

    let attachments: string[] = [];

    if (files?.length) {
      attachments = await this.s3.uploadAssets({
        files: files as Express.Multer.File[],
        path: `Story/${folderId}`,
      });
    }

    const story = await this.storyRepository.createOne({
      data: {
        folderId,

        content,

        attachments,

        createdBy: user._id,

        expiresAt: new Date(Date.now() + 24 * 60 * 60 * 1000),
      },
    });

    if (!story) {
      if (attachments.length) {
        await this.s3.deleteAssets({
          Keys: attachments.map((ele) => ({
            Key: ele,
          })),
        });
      }

      throw new BadRequestException("Fail to create story");
    }

    return story.toJSON();
  }

  async getStories(): Promise<IStory[]> {
    const stories = await this.storyRepository.find({
      filter: {
        expiresAt: {
          $gt: new Date(),
        },
      },

      projection: undefined,

      options: {
        populate: [
          {
            path: "createdBy",
          },
        ],
      },
    });

    return stories.map((story) => story.toJSON());
  }

  async viewStory(
    storyId: string,
    user: HydratedDocument<IUser>,
  ): Promise<IStory | null> {
    const story = await this.storyRepository.findOneAndUpdate({
      filter: {
        _id: new Types.ObjectId(storyId),
        expiresAt: {
          $gt: new Date(),
        },
      },

      update: {
        $addToSet: {
          views: {
            userId: user._id,
            viewedAt: new Date(),
          },
        },
      },

      options: {
        new: true,
      },
    });

    if (!story) {
      throw new NotFoundException("Story not found");
    }

    return story.toJSON();
  }
}

export const storyService = new StoryService();
