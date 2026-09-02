import { NextFunction, Request, Response } from "express";
import type { RoleEnum } from "../common/enums";
import { ForbiddenException, MapGraphQLError } from "../common/exceptions";
import type { HydratedDocument } from "mongoose";
import type { IUser } from "../common/interfaces";

export const authorization = (accessRoles: RoleEnum[]) => {
  return async (req: Request, res: Response, next: NextFunction) => {
    if (!accessRoles.includes(req.user.role)) {
      throw new ForbiddenException("Not authorized account");
    }
    next();
  };
};

export const GQLAuthorization = async(accessRoles: RoleEnum[], user:HydratedDocument<IUser>):Promise<boolean> => {
    if (!accessRoles.includes(user.role)) {
      throw MapGraphQLError(new ForbiddenException("Not Authprized Account"));
    }
    return true
  };
