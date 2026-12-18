import { NextFunction, Request, Response } from "express"

// Toutes les réponses ont la même forme : { success, data, error? }
declare module "express-serve-static-core" {
    interface Response {
        jsonSuccess(data: unknown, statusCode?: number): void
        jsonError(message: string, statusCode?: number): void
    }
}

export function jsonApiResponseMiddleware(req: Request, res: Response, next: NextFunction) {
    res.jsonSuccess = (data, statusCode = 200) => {
        res.status(statusCode).json({ success: true, data })
    }

    res.jsonError = (message, statusCode = 400) => {
        res.status(statusCode).json({ success: false, data: null, error: { message, code: statusCode } })
    }

    next() // on n'oublie pas de passer au middleware suivant
}
