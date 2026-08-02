import {
  CommentRepository,
  PostRepository,
  UserRepository,
} from "../../DB/repository";

export class DashboardService {
  private readonly userRepository = new UserRepository();
  private readonly postRepository = new PostRepository();
  private readonly commentRepository = new CommentRepository();

  private readonly DASHBOARD_LIMIT = 5;

  async dashboard() {
    const createdByPopulate = {
      path: "createdBy",
      select: "username profileImage",
    };

    const [
      users,
      deletedUsers,

      posts,
      deletedPosts,

      comments,
      deletedComments,

      latestUsers,
      latestPosts,
      latestComments,

      allPosts,
      allComments,
    ] = await Promise.all([
      // Users Count
      this.userRepository.count(),

      this.userRepository.count({
        filter: {
          paranoid: false,
          deletedAt: { $ne: null },
        },
      }),

      // Posts Count
      this.postRepository.count(),

      this.postRepository.count({
        filter: {
          paranoid: false,
          deletedAt: { $ne: null },
        },
      }),

      // Comments Count
      this.commentRepository.count(),

      this.commentRepository.count({
        filter: {
          paranoid: false,
          deletedAt: { $ne: null },
        },
      }),

      // Latest Users
      this.userRepository.find({
        filter: {},
        projection: undefined,
        options: {
          sort: {
            createdAt: -1,
          },
          limit: this.DASHBOARD_LIMIT,
        },
      }),

      // Latest Posts
      this.postRepository.find({
        filter: {},
        projection: undefined,
        options: {
          sort: {
            createdAt: -1,
          },
          limit: this.DASHBOARD_LIMIT,
          populate: [createdByPopulate],
        },
      }),

      // Latest Comments
      this.commentRepository.find({
        filter: {},
        projection: undefined,
        options: {
          sort: {
            createdAt: -1,
          },
          limit: this.DASHBOARD_LIMIT,
          populate: [
            createdByPopulate,
            {
              path: "postId",
              select: "content",
            },
          ],
        },
      }),

      // Posts Reacts
      this.postRepository.find({
        filter: {},
        projection: {
          reacts: 1,
        },
        options: {
          paranoid: false,
        },
      }),

      // Comments Reacts
      this.commentRepository.find({
        filter: {},
        projection: {
          reacts: 1,
        },
        options: {
          paranoid: false,
        },
      }),
    ]);

    const postReacts = allPosts.reduce(
      (sum, post) => sum + (post.reacts?.length ?? 0),
      0,
    );

    const commentReacts = allComments.reduce(
      (sum, comment) => sum + (comment.reacts?.length ?? 0),
      0,
    );

    return {
      generatedAt: new Date(),

      statistics: {
        users,
        deletedUsers,

        posts,
        deletedPosts,

        comments,
        deletedComments,

        postReacts,
        commentReacts,
        totalReacts: postReacts + commentReacts,

        totalContent: posts + comments,
      },

      latestUsers,
      latestPosts,
      latestComments,
    };
  }
}

export const dashboardService = new DashboardService();