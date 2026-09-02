import { Server as HttpServerType } from "node:http";
import { Server } from "socket.io";
import type { IAuthSocket } from "../../common/types/express.types";
import { redisService, TokenService } from "../../common/service";
import { chatGateway } from "../chat";

export class RealtimeGateway {
  private io!: Server;
  private tokenService: TokenService;

  constructor() {
    this.tokenService = new TokenService();
  }

  authentication = async (socket: IAuthSocket, next: any) => {
    try {
      const { user, decoded } = await this.tokenService.decodedToken({
        token:
          socket.handshake.auth.authorization ||
          socket.handshake.headers.authorization,
      });

      socket.data = { user, decoded };

      await redisService.addSocket(user._id, socket.id);

      next();
    } catch (error) {
      next(error);
    }
  };

  initializeIo = (httpServer: HttpServerType) => {
    this.io = new Server(httpServer, {
      cors: { origin: "*" },
    });

    this.io.use(this.authentication);

    this.io.on("connection", async (socket: IAuthSocket) => {


        chatGateway.registerEvents(socket, this.io)

    

      socket.on("disconnect", async () => {

        await redisService.removeSocket(
          socket.data.user._id,
          socket.id,
        );

        const connections = await redisService.getSocket(
          socket.data.user._id,
        );

        if (connections.length < 1) {
          this.io.emit("offline_user", {
            userId: socket.data.user._id,
          });
        }
      });
    });
  };
  getIo() {
    return this.io;
  }
}

export const realTimeGateway = new RealtimeGateway();