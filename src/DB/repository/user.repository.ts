import  { IUser } from "../../common/interfaces";
import { DatabaseRepository } from "./base.rebository";
import { UserModel } from "../models/user.model";

export class UserRepository extends DatabaseRepository<IUser> {
    constructor(){
            super(UserModel)
    }

}