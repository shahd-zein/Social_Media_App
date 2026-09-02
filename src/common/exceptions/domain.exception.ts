import { GraphQLError } from "graphql"
import { ApllicationException } from "./application.exception"

export const MapGraphQLError = (error: ApllicationException) =>{

    throw new GraphQLError(
        error.message || 'internalServerError',
        {
            extensions:{
                satatusCode: error.statusCode || 500,
                cause: error.cause ?? null
            }
        }
    )
}
export class BadRequestException extends ApllicationException {
    constructor(message: string="badRequest", cause?: unknown) {
        super(message, 400, cause)
    } 
}

export class conflictException extends ApllicationException {
    constructor(message: string="Conflict", cause?: unknown) {
        super(message, 409, cause)
    } 
}

export class NotFoundException extends ApllicationException {
    constructor(message: string="Notfound", cause?: unknown) {
        super(message, 404, cause)
    } 
}

export class UnauthorizedException extends ApllicationException {
    constructor(message: string="Unauthorized", cause?: unknown) {
        super(message, 401, cause)
    } 
}

export class ForbiddenException extends ApllicationException {
    constructor(message: string="Forbidden", cause?: unknown) {
        super(message, 403, cause)
    } 
}