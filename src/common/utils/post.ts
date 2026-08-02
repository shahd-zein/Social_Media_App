import type { HydratedDocument } from "mongoose";
import type { IUser } from "../interfaces";
import { AvailabilityEnum } from "../enums";

export const getAvailability = (user:HydratedDocument<IUser>)=>{
    return  [
          { availability: AvailabilityEnum.PUBLIC },
          { availability: AvailabilityEnum.ONLY_ME, createdBy: user._id },
          {
            availability: AvailabilityEnum.FRIENDS,
            createdBy: { $in: [user._id, ...(user.freinds || [])] },
          },
          { tags: { $in: [user._id] } },
        ];
}