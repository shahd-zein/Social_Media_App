import {
  type NextFunction,
  type Response,
  type Request,
  Router,
} from "express";
import { authentication, GQLvalidation, validation } from "../../middleware";
import {
  cloudFileUpload,
  fileFieldValidation,
} from "../../common/utils/multer";
import { successResponse } from "../../common/response";
import * as validators from "./post.validation";
import { postService, PostService } from "./post.service";
import {
  paginationValidationSchema,
  type PaginateDto,
} from "../../common/validation";
import {
  ReactPostParamsDto,
  type GetPostParamsDto,
  type UpdatePostBodyDto,
  type UpdatePostParamsDto,
  type ReactPostBodyDto,
} from "./post.dto";
import { commentRouter } from "../comment";

const router = Router();
router.use("/:postId/comment", commentRouter);

router.get(
  "/",
  authentication(),
  validation(paginationValidationSchema),
  async (
    req: Request,
    res: Response,
    next: NextFunction,
  ): Promise<Response> => {
    const data = await new PostService().postList(
      req.query as PaginateDto,
      req.user,
    );
    return successResponse({ res, status: 201, data });
  },
);

router.post(
  "/",
  authentication(),
  cloudFileUpload({ validation: fileFieldValidation.image }).array(
    "attachments",
    2,
  ),
  validation(validators.createPost),
  async (
    req: Request,
    res: Response,
    next: NextFunction,
  ): Promise<Response> => {
    const data = await new PostService().createPost(
      { ...req.body, files: req.files },
      req.user,
    );
    return successResponse({ res, status: 201, data });
  },
);

router.patch("/:postId",
  authentication(),
  cloudFileUpload({ validation: fileFieldValidation.image }).array(
    "attachments",
    2,
  ),
  validation(validators.updatePost),
  async (
    req: Request,
    res: Response,
    next: NextFunction,
  ): Promise<Response> => {
    const data = await new PostService().updatePost(
      req.params as UpdatePostParamsDto,
      req.body as UpdatePostBodyDto,
      req.user,
    );
    return successResponse({ res, status: 201, data });
  },
);

router.patch("/:postId/react",
  authentication(),
  validation(validators.reactPost),
  async (req, res) => {
    const data = await postService.reactPost(
      req.params as ReactPostParamsDto,
      req.body as ReactPostBodyDto,
      req.user,
    );

    return successResponse({ res, data });
  },
);

router.patch("/:postId/soft-delete",
  authentication(),
  validation(validators.deletePost),
  async (req: Request, res: Response): Promise<Response> => {
    await new PostService().softDelete(req.params.postId as string, req.user);

    return successResponse({
      res,
      status: 200,
      data: null,
    });
  },
);

router.delete(
  "/:postId/hard-delete",
  authentication(),
  validation(validators.deletePost),
  async (req, res) => {
    await new PostService().hardDelete(req.params.postId as string, req.user);

    return successResponse({
      res,
      status: 200,
      data: null,
    });
  },
);

router.patch(
  "/:postId/restore",
  authentication(),
  validation(validators.restorePost),
  async (req: Request, res: Response): Promise<Response> => {
    const data = await new PostService().restorePost(
      req.params.postId as string,
      req.user,
    );

    return successResponse({
      res,
      status: 200,
      data,
    });
  },
);

router.get(
  "/:postId",
  authentication(),
  validation(validators.getPost),
  async (req: Request, res: Response): Promise<Response> => {
    const data = await new PostService().getPost(
      (req.params as GetPostParamsDto).postId,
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
