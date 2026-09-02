import express from "express";
import {
  authRouter,
  userRouter,
  dashboardRouter,
  notificationRouter,
  schema,
  chatRouter,
  realTimeGateway,
} from "./modules";
import { postRouter } from "./modules/post";
import { storyRouter } from "./modules/story";
import { authentication, glopalErrorHandler } from "./middleware";
import { PORT } from "./config/config";
import connectDB from "./DB/connection.db";
import { redisService, s3Service } from "./common/service";
import cors from "cors";

import { pipeline } from "node:stream/promises";
import { successResponse } from "./common/response";
import { commentRouter } from "./modules/comment";
import { createHandler } from "graphql-http/lib/use/express";
import { Server as HttpServerType } from "node:http";

const s3WriteStream = pipeline;
const bootstrap = async (): Promise<void> => {
  const app: express.Express = express();

  app.use(express.json(), cors());

  app.all(
    "/graphql",
    authentication(),
    createHandler({
      schema,
      context: (req) => ({
        req: req.raw,
        user: req.raw.user,
        decoded: req.raw.decoded,
      }),
    }),
  );
  app.get(
    "/sayHi",
    (
      req: express.Request,
      res: express.Response,
      next: express.NextFunction,
    ) => {
      return successResponse({
        res,
        data: { message: "Hi from GraphQL server" },
      });
    },
  );

  app.get(
    "/",
    (
      req: express.Request,
      res: express.Response,
      next: express.NextFunction,
    ): express.Response => {
      return res.status(200).json({ message: "landing page" });
    },
  );

  app.use("/auth", authRouter);
  app.use("/user", userRouter);
  app.use("/post", postRouter);
  app.use("/chat", chatRouter);
  app.use("/comment", commentRouter);
  app.use("/dashboard", dashboardRouter);
  app.use("/notification", notificationRouter);
  app.use("/story", storyRouter);

  app.get(
    "/uploads/*path",
    async (
      req: express.Request,
      res: express.Response,
      next: express.NextFunction,
    ) => {
      const { download, fileName } = req.query as {
        download: string;
        fileName: string;
      };
      const { path } = req.params as { path: string };
      const Key = path;
      const { Body, ContentType } = await s3Service.getAsset({ Key });
      res.setHeader("Content-Type", ContentType || "application/octet-stream");
      res.set("Cross-Origin-Resource-Policy", "cross-origin");
      if (download === "true") {
        res.setHeader(
          "Content_Disposition",
          `attachment;
        filename="${fileName || Key.split("/").pop()}"`, //for download
        );
      }

      return await s3WriteStream(Body as NodeJS.ReadableStream, res);
    },
  );

  app.get(
    "/pre-signed/*path",
    async (
      req: express.Request,
      res: express.Response,
      next: express.NextFunction,
    ) => {
      const { download, fileName } = req.query as {
        download: string;
        fileName: string;
      };
      const { path } = req.params as { path: string };
      const Key = path;
      const url = await s3Service.createPreSignedFetchLink({
        Key,
        download,
        fileName,
      });
      return successResponse({ res, data: { url } });
    },
  );

  app.get(
    "/*dummy",
    (
      req: express.Request,
      res: express.Response,
      next: express.NextFunction,
    ) => {
      return res.status(404).json({ message: "Invalid application routing" });
    },
  );

  app.use(glopalErrorHandler);


try {
  await connectDB();
  await redisService.connect();

  console.log("All services ready");

  const httpServer: HttpServerType = app.listen(PORT, () => {
    console.log(`server is running on port ${PORT}`);
  });

  realTimeGateway.initializeIo(httpServer);
} catch (error) {
  console.error("Bootstrap error:", error);
}
}
export default bootstrap;
