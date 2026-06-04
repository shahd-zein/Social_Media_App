import type { Request } from "express";
import { BadRequestException } from "../../exceptions";
import type { FileFilterCallback } from "multer";

export const fileFieldValidation = {
  image: ["image/jpeg", "image/jpg", "image/png"],
  video: ["video/mp4"],
};

export const fileFilter = (validation: string[]) => {
  return function (
    req: Request,
    file: Express.Multer.File,
    callback: FileFilterCallback,
  ) {
    if (!validation.includes(file.mimetype)) {
      return callback(new BadRequestException("Invalid file format"));
    }
    return callback(null, true);
  };
};
