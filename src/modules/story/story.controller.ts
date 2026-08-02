import {
  type NextFunction,
  type Request,
  type Response,
  Router,
} from "express";
import { authentication, validation } from "../../middleware";
import { successResponse } from "../../common/response";
import { StoryService } from "./story.service";
import {
  cloudFileUpload,
  fileFieldValidation,
} from "../../common/utils/multer";
import * as validators from "./story.validation";

const router = Router();


router.post(
  "/",
  authentication(),
  cloudFileUpload({ validation: fileFieldValidation.image }).array(
    "attachments",
    2,
  ),
validation(validators.createStory),
  async (req: Request, res: Response, next: NextFunction) => {
    const data = await new StoryService().createStory(
      {
        ...req.body,
        files: req.files,
      },
      req.user,
    );

    return successResponse({
      res,
      status: 201,
      data,
    });
  },
);

router.get("/", authentication(), async (req: Request, res: Response) => {
  const data = await new StoryService().getStories();

  return successResponse({
    res,
    status: 200,
    data,
  });
});

router.patch(
  "/:storyId/view",
  authentication(),
  async (req: Request<{ storyId: string }>, res: Response) => {
    const data = await new StoryService().viewStory(
      req.params.storyId,
      req.user,
    );

    return successResponse({
      res,
      status: 200,
      data,
    });
  },
);

export default router;
