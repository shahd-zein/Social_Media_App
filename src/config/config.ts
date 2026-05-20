import { config } from "dotenv";
import { resolve } from "node:path";

config({
  path: resolve(process.cwd(), `.env.${process.env.NODE_ENV || "development"}`),
});
export const PORT = process.env.PORT;

export const DB_URI = process.env.DB_URI as string;

export const SALT_ROUND = parseInt(process.env.SALT_ROUND ?? "10");
// export const ENC_IV_LENGTH = parseInt(process.env.ENC_IV_LENGTH ?? "16");
export const ENC_KEY = process.env.ENC_KEY as string;

export const USER_ACCESS_TOKEN_SECRET_KEY = process.env
  .USER_ACCESS_TOKEN_SECRET_KEY as string;
export const USER_REFRESH_TOKEN_SECRET_KEY = process.env
  .USER_REFRESH_TOKEN_SECRET_KEY as string;

export const SYSTEM_ACCESS_TOKEN_SECRET_KEY = process.env
  .SYSTEM_ACCESS_TOKEN_SECRET_KEY as string;
export const SYSTEM_REFRESH_TOKEN_SECRET_KEY = process.env
  .SYSTEM_REFRESH_TOKEN_SECRET_KEY as string;

export const ACCESS_TOKEN_EXPIRES_IN = parseInt(
  process.env.ACCESS_TOKEN_EXPIRES_IN ?? "1800",
);
export const REFRESH_TOKEN_EXPIRES_IN = parseInt(
  process.env.REFRESH_TOKEN_EXPIRES_IN ?? "1800",
);
export const REDIS_URI = process.env.REDIS_URI as string;

export const EMAIL_APP_PASSWORD = process.env.EMAIL_APP_PASSWORD as string;
export const EMAIL_APP = process.env.EMAIL_APP as string;
export const APPLICATION_NAME = process.env.APPLICATION_NAME as string;

export const FACEBOOK_LINK = process.env.FACEBOOK_LINK as string;
export const INSTAGRAM_LINK = process.env.INSTAGRAM_LINK as string;
export const TWITTER_LINK = process.env.TWITTER_LINK as string;
export const ORIGINS = (process.env.ORIGINS?.split(",") || []) as string[];
export const CLIENT_ID = (process.env.CLIENT_ID?.split(",") || []) as string[];


console.log(process.env.PORT);
console.log(process.env.DB_URI);