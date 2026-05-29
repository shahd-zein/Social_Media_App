import express from "express";
import { authRouter, userRouter } from "./modules";
import { glopalErrorHandler } from "./middleware";
import { PORT } from "./config/config";
import connectDB from "./DB/connection.db";
import { redisService } from "./common/service";
import cors from "cors";
import { UserRepository } from "./DB/repository";
import { GenderEnum } from "./common/enums";
import { Types } from "mongoose";

const bootstrap = async (): Promise<void> => {
  const app: express.Express = express();

  app.use(express.json(), cors());

  app.get("/", (req, res) => {
    return res.status(200).json({ message: "landing page" });
  });

  app.use("/auth", authRouter);
  app.use("/user", userRouter);

  app.get("/*dummy", (req, res) => {
    return res.status(404).json({ message: "Invalid application route" });
  });

  app.use(glopalErrorHandler);

  await connectDB();
  await redisService.connect();
  console.log("All services ready");

  try {
    const userRepository = new UserRepository();

    // Soft Delete Query
    const user = await userRepository.find({
      filter: {
        paranoid: false,
        deletedAt: { $exists: true },
      },
      projection: undefined,
      options: undefined,
    });

    //  Restore / Update User
    const update = await userRepository.findOneAndUpdate({
      filter: {
        _id: Types.ObjectId.createFromHexString("6a1a0b107c07746dd65d8342"),
        paranoid: false,
      },
      update: {
        gender: GenderEnum.FEMALE,
        restoredAt: new Date(),
      },
      options: { returnDocument: "after" },
    });

    // GET PROFILE
    const profile = await userRepository.findOne({
      filter: {
        _id: Types.ObjectId.createFromHexString("6a13ab4f5b11efe8581ba4d0"),
        paranoid: false,
      },
      projection: undefined,
      options: undefined,
    });

    console.log("UPDATE:", update);
    console.log("USER:", user);
    console.log("PROFILE:", profile);

    app.listen(PORT, () => {
      console.log(`server is running on port ${PORT}`);
    });
  } catch (error) {
    console.error("Bootstrap error:", error);
  }
};

export default bootstrap;
