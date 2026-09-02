import { GraphQLString } from "graphql";
import * as UserGQLTypes from "./user.types.gql";
import * as UserGQLArgs from "./user.args.gql";
import { UserResolver, userResolver } from "./user.resolver";

export class UserGQLSchema {
  private userResolver: UserResolver;
  constructor() {
    this.userResolver = userResolver;
  }

  registerQuery() {
    return {
      profile: {
        description: "Counter Query",
        type: UserGQLTypes.profile,
        args: UserGQLArgs.profile,
        resolve: this.userResolver.profile,
      },

    };
  }

  registerMutation() {
    return {
      like: {
        type: GraphQLString,

        description: "Counter Query",

        resolve: () => {
          return `Hello`;
        },
      },
    };
  }
}
export const userGQLSchema = new UserGQLSchema();
