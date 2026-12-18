import { NextFunction, Request, Response } from "express"
import { ACCESS_TOKEN_COOKIE, accessTokenCookieOptions } from "../config/auth-cookie"
import container from "../config/dependency-injection"
import { LoginUserDTO, RegisterUserDTO } from "./auth.dto"
import { RequestValidator } from "../utils/validate-request"

export const register = async (req: Request, res: Response, next: NextFunction) => {
    try {
        const { errors, input } = await RequestValidator(RegisterUserDTO, req.body)
        if (errors) {
            return res.jsonError(errors, 400)
        }

        const id = await container.resolve("registerUserUseCase").execute({
            email: input.email,
            password: input.password,
            firstname: input.firstname,
            lastname: input.lastname,
            role: input.role,
        })

        return res.jsonSuccess({ id }, 201)
    } catch (error) {
        next(error) // EmailAlreadyUsedError -> 409 dans l'errorHandler
    }
}

export const login = async (req: Request, res: Response, next: NextFunction) => {
    try {
        const { errors, input } = await RequestValidator(LoginUserDTO, req.body)
        if (errors) {
            return res.jsonError(errors, 400)
        }

        const { token, user } = await container.resolve("loginUserUseCase").execute({
            email: input.email,
            password: input.password,
        })

        res.cookie(ACCESS_TOKEN_COOKIE, token, accessTokenCookieOptions)
        return res.jsonSuccess(user) // le token n'est PAS dans le body
    } catch (error) {
        next(error) // InvalidCredentialsError -> 401
    }
}

// authMiddleware est passé avant : req.user est déjà rempli
export const me = (req: Request, res: Response) => {
    return res.jsonSuccess(req.user)
}

export const logout = (req: Request, res: Response) => {
    // mêmes options qu'à la création, sauf la durée (le cookie expire tout de suite)
    const { maxAge, ...options } = accessTokenCookieOptions
    res.clearCookie(ACCESS_TOKEN_COOKIE, options)
    return res.jsonSuccess(null)
}
