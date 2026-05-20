import { NextFunction, Request, Response } from "express";
import { tokenTypeEnum } from "../common/enums/token.enum";
import { TokenService } from "../common/service";

export const authentication = (
  tokenType: tokenTypeEnum = tokenTypeEnum.ACCESS,
) => {
  return async (req: Request, res: Response, next: NextFunction) => {
    const tokenService = new TokenService();

    const [key, credentials] = req.headers?.authorization?.split(" ") || [];
    if (!key || !credentials) {
      throw new Error("Missing authentication key or invalid approach");
    }
    switch (key) {
      case "Basic":
        break;
      default:
        const { decoded, user } = await tokenService.decodedToken({
          token: credentials,
          tokenType,
        });
        req.user = user;
        req.decoded = decoded;
        break;
    }
    next();
  };
};
