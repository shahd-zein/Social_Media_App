import type { Server } from "socket.io";
import type { IAuthSocket } from "../../../common/types/express.types";
import { ChatEvent } from "./chat.event";

export class ChatGateway {
  private chatEvent: ChatEvent;

  constructor() {
    this.chatEvent = new ChatEvent();
  }

  registerEvents = (socket: IAuthSocket, io: Server) => {
    this.chatEvent.sayHi(socket);
    this.chatEvent.sendMessage(socket, io)
    this.chatEvent.sendGroupMessage(socket, io)
    this.chatEvent.join_room(socket, io)
  };
}

export const chatGateway = new ChatGateway();