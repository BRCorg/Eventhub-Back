import jwt from "jsonwebtoken"
import { User } from "../../domain/entities/user"
import { TokenPayload } from "../../domain/interfaces/token-generator.interface"
import { IUserRepository } from "../../domain/interfaces/user-repository.interface"

// Vérifie le token (signature + expiration), puis que l'utilisateur existe toujours
export class JwtAuthenticator {
    constructor(
        private readonly jwtSecret: string,
        private readonly userRepository: IUserRepository
    ) {}

    async authenticate(token: string): Promise<User> {
        const payload = this.verifyOrThrow(token)

        const user = await this.userRepository.findByEmail(payload.email)
        if (!user) {
            throw new Error("Utilisateur introuvable")
        }

        return user
    }

    private verifyOrThrow(token: string) {
        try {
            return jwt.verify(token, this.jwtSecret) as TokenPayload
        } catch (error) {
            if (error instanceof jwt.TokenExpiredError) {
                throw new Error("Session expirée")
            }
            throw new Error("Token invalide")
        }
    }
}
