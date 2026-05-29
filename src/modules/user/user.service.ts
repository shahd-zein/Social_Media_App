import type { HydratedDocument } from "mongoose";
import type { IUser } from "../../common/interfaces";
import { LogoutEnum } from "../../common/enums/token.enum";
import { redisService, TokenService, type RedisService } from "../../common/service";
import { ACCESS_TOKEN_EXPIRES_IN, REFRESH_TOKEN_EXPIRES_IN } from "../../config/config";
import { BadRequestException } from "../../common/exceptions";
import { UserModel } from "../../DB/models/user.model";
class UserService {
    private readonly redis: RedisService
    private readonly tokenService: TokenService
  constructor() {
    this.redis = redisService
    this.tokenService = new TokenService()
  }

  async profile(user: HydratedDocument<IUser>): Promise<any> {
    return user.toJSON();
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

async hardDelete(user: HydratedDocument<IUser>) {
await UserModel.deleteOne({ _id: user._id, force: true });

  return null;
}

 async logout({ flag }: { flag: LogoutEnum }, user: HydratedDocument<IUser>, { jti, iat, sub }: { jti: string; iat: number; sub: string }): Promise<number> {
    let status = 200
    switch (flag) {
        case LogoutEnum.ALL:
            user.changeCredentialsTime = new Date()
            await user.save()

            await this.redis.deleteKey(await this.redis.keys(`${this.redis.baseRevokeTokenKey(sub)}*`))
            break;

        default:
            await this.tokenService.createRevokeToken({
                userId: sub,
                jti,
                ttl: iat + REFRESH_TOKEN_EXPIRES_IN
            })
            status = 201
            break;
    }
    return status;
};


async  rotateToken  (user:HydratedDocument<IUser>, { sub, jti, iat }: { sub: string; jti: string; iat: number }, issuer: string) {
    if ((iat + ACCESS_TOKEN_EXPIRES_IN) * 1000 >= Date.now() + (30000)) {
        throw new BadRequestException( "current access token still valid" )
    }
    await this.tokenService.createRevokeToken({
        userId: sub,
        jti,
        ttl: iat + REFRESH_TOKEN_EXPIRES_IN
    })
    return this.tokenService.createLoginCredentials(user, issuer)
}
}

export default new UserService();
