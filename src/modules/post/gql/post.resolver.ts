import { postService, PostService } from "../post.service";
import type { IAuthUser } from "../../../common/types/express.types";
import { GQLvalidation } from "../../../middleware";
import {
  paginationValidationSchema,
  type PaginateDto,
} from "../../../common/validation";
import { reactOnPostGQL } from "../post.validation";
import type { ReactOnPostArgsLDto } from "../post.dto";
import { ReactEnum } from "../../../common/enums";
import { BadRequestException } from "../../../common/exceptions";
export class PostResolver {
  private postService: PostService;

  constructor() {
    this.postService = postService;
  }

  postList = async (
    parent: unknown,
    args: PaginateDto,
    { user, decoded }: IAuthUser,
  ) => {
    await GQLvalidation(
      paginationValidationSchema.query,
      args,
    );

    const data = await this.postService.postList(args, user);

    return {
      message: "Done",
      data,
    };
  };

reactOnPost = async (
  parent: unknown,
  args: ReactOnPostArgsLDto,
  { user }: IAuthUser,
) => {
  console.log("GRAPHQL ARGS:", args);

  const { postId, react } = args;

  await GQLvalidation<ReactOnPostArgsLDto>(
    reactOnPostGQL,
    { postId, react },
  );

  const reactMap: Record<number, ReactEnum> = {
    0: ReactEnum.LIKE,
    1: ReactEnum.LOVE,
    2: ReactEnum.CARE,
    3: ReactEnum.HAHA,
    4: ReactEnum.WOW,
    5: ReactEnum.SAD,
    6: ReactEnum.ANGRY,
  };

  const reactEnum = reactMap[react];

  if (reactEnum === undefined) {
    throw new BadRequestException("Invalid reaction");
  }

  const data = await this.postService.reactPost(
    { postId },
    { react: reactEnum },
    user,
  );

  return {
    message: "Done",
    data,
  };
};


}

export const postResolver = new PostResolver();