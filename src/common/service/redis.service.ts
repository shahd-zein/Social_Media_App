import { createClient, RedisClientType } from "@redis/client";
import { REDIS_URI } from "../../config/config";
import { EmailEnum } from "../enums";
import { Types } from "mongoose";

type RedisKeyType = { email: string; subject?: EmailEnum };

export class RedisService {
  private readonly client: RedisClientType;
  constructor() {
    this.client = createClient({ url: REDIS_URI });
    this.handleEvents();
  }
  private handleEvents() {
    this.client.on("error", (error) => {
      console.log(`REDIS ERROR ... ${error}`);
    });
    this.client.on("ready", () => {
      console.log(`REDIS IS READY...`);
    });
  }
  private connecting: Promise<void> | null = null;

  public async connect() {
    if (this.client.isOpen) return;

    if (this.connecting) {
      return this.connecting;
    }

    this.connecting = this.client.connect().then(() => {
      console.log("Redis is connected");
      this.connecting = null;
    });

    return this.connecting;
  }

  otpKey = ({
    email,
    subject = EmailEnum.CONFIRM_EMAIL,
  }: RedisKeyType): string => {
    return `OTP::User::${email}::${subject}`;
  };

  maxAttemptOtpKey = ({
    email,
    subject = EmailEnum.CONFIRM_EMAIL,
  }: RedisKeyType): string => {
    return `${this.otpKey({ email, subject })}::MaxTrial`;
  };

  blockOtpKey = ({
    email,
    subject = EmailEnum.CONFIRM_EMAIL,
  }: RedisKeyType): string => {
    return `${this.otpKey({ email, subject })}::Block`;
  };
  baseRevokeTokenKey = (userId: Types.ObjectId | string): string => {
    return `RevokeToken::${userId.toString()}`;
  };

  revokeTokenKey = (userId: Types.ObjectId | string, jti: string): string => {
    return `${this.baseRevokeTokenKey(userId)}::${jti}`;
  };

  set = async ({
    key,
    value,
    ttl,
  }: {
    key: string;
    value: any;
    ttl?: number | undefined;
  }): Promise<string | null> => {
    try {
      const data = typeof value === "string" ? value : JSON.stringify(value);

      const result = ttl
        ? await this.client.set(key, data, { EX: ttl })
        : await this.client.set(key, data);

      console.log("REDIS SET RESULT:", result, key);

      return result;
    } catch (error) {
      console.error(`Redis SET failed ${error}`);
      return null;
    }
  };

  update = async ({
    key,
    value,
    ttl,
  }: {
    key: string;
    value: string | object;
    ttl?: number | undefined;
  }): Promise<string | number | null> => {
    try {
      if (!(await this.client.exists(key))) return 0;
      return await this.set({ key, value, ttl });
    } catch (error) {
      console.log(`Fail in redis update operation ${error} `);
      return 0;
    }
  };
  get = async (key: string): Promise<any> => {
    try {
      if (!this.client.isOpen) {
        await this.connect();
      }

      const value = await this.client.get(key);

      if (!value) return null;

      try {
        return JSON.parse(value);
      } catch {
        return value;
      }
    } catch (error) {
      console.log(`Fail in redis get operation ${error}`);
      return null;
    }
  };
  ttl = async (key: string): Promise<number> => {
    try {
      return await this.client.ttl(key);
    } catch (error) {
      console.log(`Fail in redis ttl operation ${error} `);
      return -2;
    }
  };
  exists = async (key: string): Promise<number> => {
    try {
      return await this.client.exists(key);
    } catch (error) {
      console.log(`Fail in redis exists operation ${error} `);
      return -2;
    }
  };

  incr = async (key: string): Promise<number> => {
    try {
      return await this.client.incr(key);
    } catch (error) {
      console.log(`Fail in redis incr operation ${error} `);
      return -2;
    }
  };

  expire = async ({
    key,
    ttl,
  }: {
    key: string;
    ttl: number;
  }): Promise<number> => {
    try {
      return await this.client.expire(key, ttl);
    } catch (error) {
      console.log(`Fail in redis add-expire ope ration ${error} `);
      return 0;
    }
  };
  mGet = async (keys: string[]): Promise<(string | null)[]> => {
    try {
      if (!keys.length) {
        return [];
      }

      return await this.client.mGet(keys);
    } catch (error) {
      console.log(`Fail in redis mGet operation ${error}`);

      return [];
    }
  };
  keys = async (prefix: string): Promise<string[]> => {
    try {
      return await this.client.keys(`${prefix}*`);
    } catch (error) {
      console.log(`Fail in redis keys operation ${error} `);
      return [];
    }
  };
  deleteKey = async (key: string | string[]): Promise<number> => {
    try {
      if (
        (Array.isArray(key) && !key.length) ||
        (!Array.isArray(key) && !key)
      ) {
        return 0;
      }

      return await this.client.del(key);
    } catch (error) {
      console.log(`Fail in redis delete operation ${error}`);

      return 0;
    }
  };

  FCM_key(userId: Types.ObjectId | string) {
    return `user:FCM:${userId.toString()}`;
  }
  async addFCM(userId: Types.ObjectId | string, FCMToken: string) {
    return await this.client.sAdd(this.FCM_key(userId), FCMToken);
  }

  async removeFCM(userId: Types.ObjectId | string, FCMToken: string) {
    return await this.client.sRem(this.FCM_key(userId), FCMToken);
  }
  async getFCMs(userId: Types.ObjectId | string) {
    return await this.client.sMembers(this.FCM_key(userId));
  }

  async hasFCMs(userId: Types.ObjectId | string) {
    return await this.client.sCard(this.FCM_key(userId));
  }

  async removeFCMUser(userId: Types.ObjectId | string) {
    return await this.client.del(this.FCM_key(userId));
  }

  socketKey(userId:Types.ObjectId | string){
    return  `user: sockets:${userId.toString()}`
  }

  async addSocket(userId: Types.ObjectId | string, socketId: string) {
    return await this.client.sAdd(this.socketKey(userId), socketId);
  }

  async removeSocket(userId: Types.ObjectId | string, socketId: string) {
    return await this.client.sRem(this.socketKey(userId), socketId);
  }

    async getSocket(userId: Types.ObjectId | string) {
    return await this.client.sMembers(this.socketKey(userId));
  }

    async hasSocket(userId: Types.ObjectId | string) {
    return await this.client.SCARD(this.socketKey(userId));
  }

    async removeUser(userId: Types.ObjectId | string) {
    return await this.client.del(this.socketKey(userId));
  }

























}

export const redisService = new RedisService();
