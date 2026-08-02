import {
  DeleteObjectCommand,
  DeleteObjectsCommand,
  GetObjectCommand,
  ListObjectsV2Command,
  ObjectCannedACL,
  PutObjectCommand,
  S3Client,
  type CompleteMultipartUploadCommandOutput,
  type DeleteObjectCommandOutput,
  type DeleteObjectsCommandOutput,
  type GetObjectCommandOutput,
  type ListObjectsV2CommandOutput,
} from "@aws-sdk/client-s3";
import { Upload } from "@aws-sdk/lib-storage";
import { createReadStream } from "fs";
import { randomUUID } from "crypto";

import {
  APPLICATION_NAME,
  AWS_ACCESS_KEY_ID,
  AWS_BUCKET_NAME,
  AWS_EXPIRES_IN,
  AWS_REGION,
  AWS_SECRET_ACCESS_KEY,
} from "../../config/config";

import { BadRequestException } from "../exceptions";
import { StorageApproachEnum, UploadApproachEnum } from "../enums";
import { getSignedUrl } from "@aws-sdk/s3-request-presigner";

export class S3Service {
  private client: S3Client;
  constructor() {
    this.client = new S3Client({
      region: AWS_REGION,
      credentials: {
        accessKeyId: AWS_ACCESS_KEY_ID,
        secretAccessKey: AWS_SECRET_ACCESS_KEY,
      },
    });
  }

  async uploadAsset({
    storageApproach = StorageApproachEnum.MEMORY,
    Bucket = AWS_BUCKET_NAME,
    path = "general",
    file,
    ACL = ObjectCannedACL.private,
    ContentType,
  }: {
    storageApproach?: StorageApproachEnum;
    Bucket?: string;
    path?: string;
    file: Express.Multer.File;
    ACL?: ObjectCannedACL;
    ContentType?: string;
  }): Promise<string> {
    const command = new PutObjectCommand({
      Bucket,
      Key: `${APPLICATION_NAME}/${path}/${randomUUID()}__${file.originalname}`,
      ACL,
      Body:
        storageApproach === StorageApproachEnum.MEMORY
          ? file.buffer
          : createReadStream(file.path),
      ContentType: file.mimetype || ContentType,
    });

    if (!command.input.Key) {
      throw new BadRequestException("File to upload this asset");
    }

    try {
      const result = await this.client.send(command);
      console.log("S3 SUCCESS:", result);
    } catch (err) {
      console.log("S3 ERROR:", err);
      throw err;
    }

    return command.input.Key;
  }

  async uploadLargeAsset({
    storageApproach = StorageApproachEnum.DISK,
    Bucket = AWS_BUCKET_NAME,
    path = "general",
    file,
    ACL = ObjectCannedACL.private,
    ContentType,
    partSize = 5,
  }: {
    storageApproach?: StorageApproachEnum;
    Bucket?: string;
    path?: string;
    file: Express.Multer.File;
    ACL?: ObjectCannedACL;
    ContentType?: string | undefined;
    partSize?: number;
  }): Promise<CompleteMultipartUploadCommandOutput> {
    const uploadFile = new Upload({
      client: this.client,
      params: {
        Bucket,
        Key: `${APPLICATION_NAME}/${path}/${randomUUID()}__${file.originalname}`,
        ACL,
        Body:
          storageApproach === StorageApproachEnum.MEMORY
            ? file.buffer
            : createReadStream(file.path),
        ContentType: file.mimetype || ContentType,
      },
      partSize: partSize * 1024 * 1024,
    });

    uploadFile.on("httpUploadProgress", (progress) => {
      console.log(progress);

      if (progress.loaded && progress.total) {
        console.log(
          `File Upload is ${(progress.loaded / progress.total) * 100}%`,
        );
      }
    });

    return await uploadFile.done();
  }

  async uploadAssets({
    uploadApproach = UploadApproachEnum.SMALL,
    storageApproach = StorageApproachEnum.MEMORY,
    Bucket = AWS_BUCKET_NAME,
    path = "general",
    files,
    ACL = ObjectCannedACL.private,
    ContentType,
  }: {
    uploadApproach?: UploadApproachEnum;
    storageApproach?: StorageApproachEnum;
    Bucket?: string;
    path?: string;
    files: Express.Multer.File[];
    ACL?: ObjectCannedACL;
    ContentType?: string;
  }): Promise<string[]> {
    let urls: string[] = [];
    if (uploadApproach === UploadApproachEnum.LARGE) {
      const data = await Promise.all(
        files.map((file) =>
          this.uploadLargeAsset({
            storageApproach,
            Bucket,
            path,
            file,
            ACL,
            ContentType: file.mimetype || ContentType || "",
          }),
        ),
      );
      urls = data.map((ele) => ele.Key as string);
    } else {
      urls = await Promise.all(
        files.map((file) =>
          this.uploadAsset({
            storageApproach,
            Bucket,
            path,
            file,
            ACL,
            ContentType: file.mimetype || ContentType || "",
          }),
        ),
      );
    }
    return urls;
  }

  async createPreSignedUploadLink({
    Bucket = AWS_BUCKET_NAME,
    path = "general",
    ContentType,
    Originalname,
    expiresIn = AWS_EXPIRES_IN,
  }: {
    Bucket?: string;
    path?: string;
    ContentType?: string;
    Originalname?: string;
    expiresIn?: number;
  }): Promise<{ url: string; key: string }> {
    const command = new PutObjectCommand({
      Bucket,
      Key: `${APPLICATION_NAME}/${path}/${randomUUID()}__${Originalname}`,
      ContentType,
    });

    if (!command.input.Key) {
      throw new BadRequestException("File to upload this asset");
    }

    const url = await getSignedUrl(this.client, command, { expiresIn });

    return { url, key: command.input.Key };
  }

  async createPreSignedFetchLink({
    Bucket = AWS_BUCKET_NAME,
    Key,
    expiresIn = AWS_EXPIRES_IN,
    fileName,
    download,
  }: {
    Bucket?: string;
    Key: string;
    expiresIn?: number;
    fileName?: string;
    download?: string;
  }): Promise<string> {
    const command = new GetObjectCommand({
      Bucket,
      Key,
      ResponseContentDisposition:
        download === "true"
          ? `attachment; filename="${fileName || Key.split("/").pop()}"`
          : undefined,
    });

    const url = await getSignedUrl(this.client, command, { expiresIn });

    return url;
  }

  async getAsset({
    Bucket = AWS_BUCKET_NAME,
    Key,
  }: {
    Bucket?: string;
    Key: string;
  }): Promise<GetObjectCommandOutput> {
    console.log("KEY:", Key);
    console.log("TYPE:", typeof Key);
    const command = new GetObjectCommand({
      Bucket,
      Key,
    });

    return await this.client.send(command);
  }

  async deleteAsset({
    Bucket = AWS_BUCKET_NAME,
    Key,
  }: {
    Bucket?: string;
    Key: string;
  }): Promise<DeleteObjectCommandOutput> {
    console.log("KEY:", Key);
    console.log("TYPE:", typeof Key);
    const command = new DeleteObjectCommand({
      Bucket,
      Key,
    });

    return await this.client.send(command);
  }

    async deleteAssets({
    Bucket = AWS_BUCKET_NAME,
    Keys,
  }: {
    Bucket?: string;
    Keys: {Key:string}[];
  }): Promise<DeleteObjectsCommandOutput> {
    console.log("KEY:", Keys);
    console.log("TYPE:", typeof Keys);
    const command = new DeleteObjectsCommand({
      Bucket,
      Delete:{
        Objects: Keys,
        Quiet: false
      }
    });

    return await this.client.send(command);
  }

    async listFolderDir({
    Bucket = AWS_BUCKET_NAME,
    prefix
  }: {
    Bucket?: string;
    prefix: string;
  }): Promise<ListObjectsV2CommandOutput> {
    const command = new ListObjectsV2Command({
      Bucket,
      Prefix: `${APPLICATION_NAME}/${prefix}`
    });

    return await this.client.send(command);
  }

  
    async deleteFolderByPrefix({
    Bucket = AWS_BUCKET_NAME,
    prefix
  }: {
    Bucket?: string;
    prefix: string;
  }): Promise<DeleteObjectsCommandOutput> {
    const result = await this.listFolderDir({Bucket, prefix})
    const Keys = result.Contents?.map(ele => {return {Key:ele.Key}}) as {Key: string} []
    return await this.deleteAssets({Bucket, Keys})
  }

  
}

export const s3Service = new S3Service();
