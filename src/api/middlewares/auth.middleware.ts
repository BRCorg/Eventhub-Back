import { NextFunction, Request, Response } from "express"
import { TokenPayload } from "../../domain/interfaces/token-generator.interface"
import { ACCESS_TOKEN_COOKIE } from "../config/auth-cookie"
import container from "../config/dependency-injection"

declare module "express-serve-static-core" {
    interface Request {
        user?: TokenPayload
    }
}

// Lit le token dans le cookie et remplit req.user
export const authMiddleware = async (req: Request, res: Response, next: NextFunction) => {
    const token = req.cookies[ACCESS_TOKEN_COOKIE]
    if (!token) {
        return res.jsonError("Non connecté", 401)
    }

    try {
        const user = await container.resolve("authenticator").authenticate(token)
        req.user = { userId: user.props.id, role: user.props.role, email: user.props.email }
    } catch (error) {
        // token invalide, expiré ou utilisateur supprimé : 401, pas 500
        return res.jsonError(error instanceof Error ? error.message : "Non connecté", 401)
    }

    next()
}
