import type { Server } from "socket.io";
import type { IAuthSocket } from "../../../common/types/express.types";
import { Socketvalidation } from "../../../middleware";
import { chatService,  ChatService } from "../chat.service";
import * as validators from '../chat.validation'
import  { redisService, RedisService } from "../../../common/service";
export class ChatEvent {
  [x: string]: any;
    private redisService: RedisService
    private chatService : ChatService;
    constructor(){
        this.redisService = redisService
        this.chatService = chatService
    }

    sayHi =  (socket:IAuthSocket)=> {
        return socket.on("sayHi", async (data: { name: string }) => {
    try {
        await Socketvalidation<{name: string}>(validators.sayHi, data)
        console.log({ data });
        const result = this.chatService.sayHi()
        socket.emit("sayHi", result)
    } 
    catch (error: any) {
        socket.emit("custom_error", {
        statusCode: error.statusCode,
        name: error.name,
        message: error.message,
        cause: error.cause,
            });
        }
    });
}

sendMessage = (socket:IAuthSocket, io: Server)=>{
    return socket.on("sendMessage", async({content, sendTo}:{sendTo:string, content:string})=>{
        try {
            console.log({content, sendTo})
            await this.chatService.sendMessage({content, sendTo}, socket.data.user)
            io.to(await this.redisService.getSocket(socket.data.user._id)).emit("successMessage", {content, sendTo})
            const receiverSocketIds = await this.redisService.getSocket(sendTo)
            if (receiverSocketIds.length) {
                socket.to(receiverSocketIds).emit("newMessage", {content, from:socket.data.user})
            }
        } catch (error) {
            socket.emit("custom_error", error)
        }
    })
}

sendGroupMessage = (socket:IAuthSocket, io: Server)=>{
    return socket.on("sendGroupMessage", async({content, groupId}:{groupId:string, content:string})=>{
        try {
            console.log({content, groupId})
            const roomId = await this.chatService.sendGroupMessage({content, groupId}, socket.data.user)
            io.to(await this.redisService.getSocket(socket.data.user._id)).emit("successMessage", {content, groupId})
            socket.to(roomId).emit("newMessage", {content,groupId})
        } catch (error) {
            socket.emit("custom_error", error)
        }
    }) 
}


join_room = (socket:IAuthSocket, io: Server)=>{
    return socket.on("join_room", async({roomId}:{roomId:string})=>{
        try {
            console.log({socket:socket.data.user._id, roomId})
            socket.join(roomId)        
        } catch (error) {
            console.log({roomId})
            socket.emit("custom_error", error)
        }
    }) 
}







}
export const chatEvent = new ChatEvent()