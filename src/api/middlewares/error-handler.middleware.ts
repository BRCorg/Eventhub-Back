import { NextFunction, Request, Response } from "express"
import { DomainError, EmailAlreadyUsedError, EventNotFoundError, ForbiddenError, InvalidCredentialsError } from "../../domain/errors"

// Dernier middleware : traduit une erreur en réponse HTTP
export const errorHandlerMiddleware = (error: unknown, req: Request, res: Response, next: NextFunction) => {
    // du plus précis au plus général : ces erreurs sont aussi des DomainError
    if (error instanceof EmailAlreadyUsedError) return res.jsonError(error.message, 409)
    if (error instanceof InvalidCredentialsError) return res.jsonError(error.message, 401)
    if (error instanceof ForbiddenError) return res.jsonError(error.message, 403)
    if (error instanceof EventNotFoundError) return res.jsonError(error.message, 404)
    if (error instanceof DomainError) return res.jsonError(error.message, 400)

    // corps de requête qui n'est pas du JSON valide
    if (error instanceof SyntaxError) return res.jsonError("Requête invalide", 400)

    // le reste (base injoignable, bug…) : on le logge, mais le client ne voit aucun détail technique
    console.error(error)
    res.jsonError("Une erreur est survenue", 500)
}
