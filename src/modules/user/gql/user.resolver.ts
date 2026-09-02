import { UserService } from "../user.service";
import type { IUser } from "../../../common/interfaces";

import type { IAuthUser } from "../../../common/types/express.types";
import { GQLAuthorization, GQLvalidation } from "../../../middleware";
import { endpoint } from "../user.authorization";
import { profileGQL } from "../user.validation";
export class UserResolver {
  private userService: UserService;
  constructor() {
    this.userService = new UserService();
  }

  profile = async (
    parent: unknown,
    args: { search?: string | undefined },
    { user }: IAuthUser,
  ): Promise<{ message: string; data: IUser }> => {
    await GQLAuthorization(endpoint.profile, user);
    await GQLvalidation<{ search?: string | undefined }>(profileGQL, args);
    const data = await this.userService.profile(user);

    return {
      message: "Hello",
      data,
    };
  };
}
export const userResolver = new UserResolver();
