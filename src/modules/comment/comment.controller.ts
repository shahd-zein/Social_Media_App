import {
  type NextFunction,
  type Response,
  type Request,
  Router,
} from "express";
import { authentication, validation } from "../../middleware";
import {
  cloudFileUpload,
  fileFieldValidation,
} from "../../common/utils/multer";
import { successResponse } from "../../common/response";
import * as validators from "./comment.validation";
import { commentService, CommentService } from "./comment.service";
import type {
  CreateCommentParamsDto,
  CreateReplyOnCommentParamsDto,
  ReactCommentBodyDto,
  ReactCommentParamsDto,
} from "./comment.dto";
import type { IComment } from "../../common/interfaces";

const router = Router({ mergeParams: true });

router.post(
  "/",
  authentication(),
  cloudFileUpload({ validation: fileFieldValidation.image }).array(
    "attachments",
    2,
  ),
  validation(validators.createComment),
  async (
    req: Request,
    res: Response,
    next: NextFunction,
  ): Promise<Response> => {
    const data = await new CommentService().createComment(
      req.params as CreateCommentParamsDto,
      { ...req.body, files: req.files },
      req.user,
    );
    return successResponse<IComment>({ res, status: 201, data });
  },
);

router.post("/:commentId/reply",
  authentication(),
  cloudFileUpload({ validation: fileFieldValidation.image }).array(
    "attachments",
    2,
  ),
  validation(validators.replyOnComment),
  async (
    req: Request,
    res: Response,
    next: NextFunction,
  ): Promise<Response> => {
    const data = await new CommentService().replyOnComment(
      req.params as CreateReplyOnCommentParamsDto,
      { ...req.body, files: req.files },
      req.user,
    );
    return successResponse<IComment>({ res, status: 201, data });
  },
);

router.patch(
  "/:commentId/react",
  authentication(),
  validation(validators.reactComment),
  async (req, res) => {
    const data = await commentService.reactComment(
      req.params as ReactCommentParamsDto,
      req.body as ReactCommentBodyDto,
      req.user,
    );

    return successResponse<IComment>({
      res,
      status: 200,
      data,
    });
  },
);

router.patch("/:commentId/soft-delete",
  authentication(),
  validation(validators.deleteComment),
  async (req: Request, res: Response): Promise<Response> => {
    await new CommentService().softDelete(
      req.params.commentId as string,
      req.user,
    );

    return successResponse({
      res,
      status: 200,
      data: null,
    });
  },
);



router.delete(
  "/:commentId/hard-delete",
  authentication(),
  validation(validators.deleteComment),
  async (req: Request, res: Response): Promise<Response> => {
    await new CommentService().hardDelete(
      req.params.commentId as string,
      req.user,
    );

    return successResponse({
      res,
      status: 200,
      data: null,
    });
  },
);

router.patch(
  "/:commentId/restore",
  authentication(),
  validation(validators.restoreComment),
  async (req: Request, res: Response): Promise<Response> => {
    const data = await new CommentService().restoreComment(
      req.params.commentId as string,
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
