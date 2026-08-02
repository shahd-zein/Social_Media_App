import type { Types } from "mongoose";
import type { IUser } from "./user.interface";
import type { ReactEnum } from "../enums/react.enum";

export interface IReact {
  userId: Types.ObjectId | IUser;
  react: ReactEnum;
}