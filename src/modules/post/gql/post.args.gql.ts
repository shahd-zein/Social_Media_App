import {
  GraphQLEnumType,
  GraphQLID,
  GraphQLInt,
  GraphQLNonNull,
  GraphQLString,
} from "graphql";

export const ReactGQLEnumType = new GraphQLEnumType({
        name: "ReactEnum",
        values: {
        Like: {value: 0},
        Love: {value: 1},
        Care : {value: 2},
        Haha : {value: 3},
        Wow : {value: 4},
        Sad: {value: 5},
        Angry: {value: 6},
    },
    })

export const postList = {
    page: { type: GraphQLInt },
    size: { type: GraphQLInt },
    search: { type: GraphQLString },
};

export const reactOnPost = {
    postId: { type: new GraphQLNonNull(GraphQLID) },
    react: {
    type:  new GraphQLNonNull(ReactGQLEnumType),
    }
}
