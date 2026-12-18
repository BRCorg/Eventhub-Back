import jwt from "jsonwebtoken"
import { ITokenGenerator, TokenPayload } from "../../domain/interfaces/token-generator.interface"

export class JwtTokenGenerator implements ITokenGenerator {
    constructor(private readonly jwtSecret: string) {}

    generate(payload: TokenPayload) {
        return jwt.sign(payload, this.jwtSecret, { expiresIn: "1d" }) // la même durée que le cookie
    }
}
