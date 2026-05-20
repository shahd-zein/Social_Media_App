import { Router, type NextFunction,  type Response,  type Request} from "express";
import { successResponse } from "../../common/response";
import UserService from "./user.service";
import { authentication, authorization } from "../../middleware";
import { endpoint } from "./user.authorization";
import { tokenTypeEnum } from "../../common/enums/token.enum";

    const router = Router();

    router.get("/",
        authentication(),
        authorization(endpoint.profile),
        async(req: Request, res:Response, next:NextFunction) => {
    const data = await UserService.profile(req.user)
        return successResponse({ res, data })
    })

router.post("/logout", authentication(), async(req, res, next)=>{
    const status = await UserService.logout(req.body, req.user, req.decoded as { jti: string; iat: number; sub: string })
    return successResponse({res, status})
})

router.post("/rotate-token",
    authentication(tokenTypeEnum.REFRESH),
    async (req, res, next) => {
        const credentials = await UserService.rotateToken(req.user, req.decoded as { jti: string; iat: number; sub: string }, `${req.protocol}://${req.host}`)

        return successResponse({ res, status:201, data:{...credentials}})
    })













    
    export default router;
