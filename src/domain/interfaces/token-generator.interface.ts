import { Role } from "../enums/role.enum"

// Ce que contient le JWT : de quoi savoir qui est connecté, rien de secret
export interface TokenPayload {
    userId: string
    role: Role
    email: string
}

export interface ITokenGenerator {
    generate(payload: TokenPayload): string
}
