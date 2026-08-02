import { NotificationModel } from "../models";
import { DatabaseRepository } from "./base.repository";
import type { INotification } from "../../common/interfaces";

export class NotificationRepository extends DatabaseRepository<INotification> {
  constructor() {
    super(NotificationModel);
  }
}
