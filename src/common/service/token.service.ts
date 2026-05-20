import jwt, { type JwtPayload, type SignOptions } from "jsonwebtoken";
import {
  ACCESS_TOKEN_EXPIRES_IN,
  REFRESH_TOKEN_EXPIRES_IN,
  SYSTEM_ACCESS_TOKEN_SECRET_KEY,
  SYSTEM_REFRESH_TOKEN_SECRET_KEY,
  USER_ACCESS_TOKEN_SECRET_KEY,
  USER_REFRESH_TOKEN_SECRET_KEY,
} from "../../config/config";
import { RoleEnum } from "../enums";
import { tokenTypeEnum } from "../enums/token.enum";
import { BadRequestException, NotFoundException } from "../exceptions";
import { UserRepository } from "../../DB/repository";
import { RedisService } from "./redis.service";
import type { HydratedDocument, Types } from "mongoose";
import type { IUser } from "../interfaces";
import { randomUUID } from "crypto";

type SignaturesType = { accessSignature: string; refreshSignature: string };

export class TokenService {
  private readonly userRepository: UserRepository;
  private readonly redis: RedisService;
  constructor() {
    this.userRepository = new UserRepository();
    this.redis = new RedisService();
  }

  sign = async ({
    payload,
    secret = USER_ACCESS_TOKEN_SECRET_KEY,
    options,
  }: {
    payload: object;
    secret?: string;
    options?: SignOptions;
  }): Promise<string> => {
    return jwt.sign(payload, secret, options);
  };

  verify = async ({
    token,
    secret = USER_ACCESS_TOKEN_SECRET_KEY,
    options,
  }: {
    token: string;
    secret?: string;
    options?: SignOptions;
  }): Promise<JwtPayload> => {
    return jwt.verify(token, secret) as JwtPayload;
  };

  detectSignatureLevel = async (role: RoleEnum): Promise<SignaturesType> => {
    let signature: SignaturesType;
    switch (role) {
      case RoleEnum.ADMIN:
        signature = {
          accessSignature: SYSTEM_ACCESS_TOKEN_SECRET_KEY,
          refreshSignature: SYSTEM_REFRESH_TOKEN_SECRET_KEY,
        };

        break;

      default:
        signature = {
          accessSignature: USER_ACCESS_TOKEN_SECRET_KEY,
          refreshSignature: USER_REFRESH_TOKEN_SECRET_KEY,
        };

        break;
    }
    return signature;
  };

  getTokenSignature = async (
    tokenType = tokenTypeEnum.ACCESS,
    signatureLevel: RoleEnum,
  ): Promise<string> => {
    const signatures = await this.detectSignatureLevel(signatureLevel);
    let signature;
    switch (tokenType) {
      case tokenTypeEnum.REFRESH:
        signature = signatures.refreshSignature;

        break;

      default:
        signature = signature = signatures.accessSignature;

        break;
    }
    return signature;
  };

  decodedToken = async ({
    token,
    tokenType = tokenTypeEnum.ACCESS,
  }: {
    token: string;
    tokenType: tokenTypeEnum;
  }): Promise<{ user: HydratedDocument<IUser>; decoded: JwtPayload }> => {
    const decoded = jwt.decode(token) as JwtPayload;
    console.log({ decoded });

    if (!decoded?.aud?.length) {
      throw new BadRequestException("Missing token audience");
    }
    const [tokenApproach, signatureLevel] = decoded.aud || [];
    console.log({ tokenApproach });
    if (tokenApproach == undefined || signatureLevel == undefined) {
      throw new BadRequestException("Missing token audience");
    }
    if (tokenType != (tokenApproach as unknown as tokenTypeEnum)) {
      throw new BadRequestException(
        `unexpected token mechanism we expected ${tokenType} while you have used ${tokenApproach}`,
      );
    }

    if (
      decoded.jti &&
      (await this.redis.get(
        this.redis.revokeTokenKey(decoded.sub as string, decoded.jti),
      ))
    ) {
      throw new BadRequestException("Invalid login session");
    }
    const secret = await this.getTokenSignature(
      tokenApproach as unknown as tokenTypeEnum,
      signatureLevel as unknown as RoleEnum,
    );

    const verifiedData = jwt.verify(token, secret);
    console.log({ verifiedData });

    const user = await this.userRepository.findOne({
      filter: {
        _id: verifiedData.sub as string,
      },
      projection: undefined,
      options: undefined,
    });
    if (!user) {
      throw new NotFoundException("Not Registered Account");
    }

    const tokenIssuedAt =
      typeof decoded.iat === "number" ? decoded.iat * 1000 : 0;
    console.log({
      changeCredentialsTime: user.changeCredentialsTime?.getTime(),
      iat: tokenIssuedAt,
    });
    if (
      user.changeCredentialsTime &&
      user.changeCredentialsTime.getTime() >=
        ((decoded.iat as number) || 0) * 1000
    ) {
      throw new BadRequestException("Invalid login session");
    }
    return { user, decoded };
  };

  createLoginCredentials = async (
    user: HydratedDocument<IUser>,
    issuer: string,
  ): Promise<{ access_token: string; refresh_token: string }> => {
    const { accessSignature, refreshSignature } =
      await this.detectSignatureLevel(user.role);

    const jwtId = randomUUID();
    const access_token = await this.sign({
      payload: { sub: user._id, extra: 250, jti: jwtId },
      secret: accessSignature,
      options: {
        issuer,
        audience: [
          tokenTypeEnum.ACCESS as unknown as string,
          user.role as unknown as string,
        ],
        expiresIn: ACCESS_TOKEN_EXPIRES_IN,
      },
    });
    const refresh_token = jwt.sign(
      { sub: user._id, extra: 250, jti: jwtId },
      refreshSignature,
      {
        issuer,
        audience: [
          tokenTypeEnum.REFRESH as unknown as string,
          user.role as unknown as string,
        ],
        expiresIn: REFRESH_TOKEN_EXPIRES_IN,
      },
    );
    return { access_token, refresh_token };
  };
  createRevokeToken = async ({
    userId,
    jti,
    ttl,
  }: {
    userId: Types.ObjectId | string;
    jti: string;
    ttl: number;
  }) => {
    await this.redis.set({
      key: this.redis.revokeTokenKey(String(userId), jti),
      value: jti,
      ttl,
    });
  };
}
