import express from "express";
import { authRouter, userRouter } from "./modules";
import { glopalErrorHandler } from "./middleware";
import { PORT } from "./config/config";
import connectDB from "./DB/connection.db";
import { redisService } from "./common/service";
import cors from "cors";

const bootstrap = async (): Promise<void> => {
  const app: express.Express = express();
  app.use(express.json(), cors());
  app.get(
    "/",
    (
      req: express.Request,
      res: express.Response,
      next: express.NextFunction,
    ) => {
      return res.status(200).json({ message: "landing page" });
    },
  );

  //appleation routes
  app.use("/auth", authRouter);
  app.use("/user", userRouter);

  app.get(
    "/*dummy",
    (
      req: express.Request,
      res: express.Response,
      next: express.NextFunction,
    ) => {
      return res.status(404).json({ message: "Invalid applecation rout" });
    },
  );

  //applecation-error
  app.use(glopalErrorHandler);
  await connectDB();
await redisService.connect();
console.log("All services ready");
  app.listen(PORT, () => {
    console.log(`server is runing on port ${PORT}`);
  });
  //   console.log("Applecation bootstrapped successfully");
};

export default bootstrap;
