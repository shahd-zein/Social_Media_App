import {
  GraphQLID,
  GraphQLList,
  GraphQLEnumType,
  GraphQLNonNull,
  GraphQLObjectType,
  GraphQLString,
} from "graphql";
import { GenderEnum, ProviderEnum, RoleEnum } from "../../../common/enums";
import type { HydratedDocument } from "mongoose";
import type { IUser } from "../../../common/interfaces";

export const GenderGQLEnumType = new GraphQLEnumType({
  name: "GenderGQLEnumType",
  values: {
    MALE: { value: GenderEnum.MALE },
    FEMALE: { value: GenderEnum.FEMALE },
  },
});
export const ProviderGQLEnumType = new GraphQLEnumType({
  name: "ProviderGQLEnumType",
  values: {
    SYSTEM: { value: ProviderEnum.SYSTEM },
    GOOGLE: { value: ProviderEnum.GOOGLE },
  },
});
export const RoleGQLEnumType = new GraphQLEnumType({
  name: "RoleGQLEnumType",
  values: {
    USER: { value: RoleEnum.USER },
    ADMIN: { value: RoleEnum.ADMIN },
  },
});

export const OneUserType: GraphQLObjectType = new GraphQLObjectType({
          name: "OneUserType",
          fields: () => ({
            _id: { type: new GraphQLNonNull(GraphQLID) },
            firstName: { type: new GraphQLNonNull(GraphQLString) },
            lastName: { type: new GraphQLNonNull(GraphQLString) },
            username: { type: GraphQLString,
              resolve:(parent:HydratedDocument<IUser>)=>
              {
                console.log({parent});
                return parent.gender === GenderEnum.MALE ? `Mr:${parent.username}` : `Mis:${parent.username}`
              }
            },
            email: { type: new GraphQLNonNull(GraphQLString) },
            phone: { type: GraphQLString },
            password: { type: GraphQLString },
            profilePicture: { type: GraphQLString },
            profileCoverPicture: { type: new GraphQLList(GraphQLString) },

            gender: { type: GenderGQLEnumType },
            role: { type: RoleGQLEnumType },
            provider: { type: ProviderGQLEnumType },

            changeCredentialsTime: { type: GraphQLString },
            DOB: { type: GraphQLString },
            confirmEmail: { type: GraphQLString },
            updatedAt: { type: GraphQLString },
            createdAt: { type: new GraphQLNonNull(GraphQLString) },
            deletedAt: { type: GraphQLString },
            restoredAt: { type: GraphQLString },

            friends: {type: new GraphQLList(OneUserType)},
        }),
})

export const profile = new GraphQLNonNull(
  new GraphQLObjectType({
    name: "ProfileResponse",
    description: "User Profile",
    fields: {
      message: { type: new GraphQLNonNull(GraphQLString) },
      data: {type: OneUserType}, 
    },
  }),
);
