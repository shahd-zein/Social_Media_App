
import type { IStory } from "../../common/interfaces";
import { StoryModel } from "../models";
import { DatabaseRepository } from "./base.repository";

export class StoryRepository extends DatabaseRepository<IStory> {
  constructor() {
    super(StoryModel);
  }
}