import { IPost } from "../../common/interfaces";
import { DatabaseRepository } from "./base.repository";
import { PostModel } from "../models";

export class PostRepository extends DatabaseRepository<IPost> {
  constructor() {
    super(PostModel);
  }
}
