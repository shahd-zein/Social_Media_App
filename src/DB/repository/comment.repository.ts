import { DatabaseRepository } from "./base.repository";
import { commentModel } from "../models";
import type { IComment } from "../../common/interfaces";

export class CommentRepository extends DatabaseRepository<IComment> {
  constructor() {
    super(commentModel);
  }
}
