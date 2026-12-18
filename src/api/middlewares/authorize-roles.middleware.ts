import { NextFunction, Request, Response } from "express"
import { Role } from "../../domain/enums/role.enum"

// À placer APRÈS authMiddleware : authorizeRolesMiddleware(Role.ADMIN, Role.ORGANIZER)
export const authorizeRolesMiddleware = (...allowedRoles: Role[]) => (req: Request, res: Response, next: NextFunction) => {
    if (!req.user) {
        return res.jsonError("Non connecté", 401)
    }

    if (!allowedRoles.includes(req.user.role)) {
        return res.jsonError("Accès refusé", 403) // connecté, mais pas le droit
    }

    next()
}
