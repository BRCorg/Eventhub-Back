import { InvalidCredentialsError } from "../../domain/errors"
import { IPasswordHasher } from "../../domain/interfaces/password-hasher.interface"
import { ITokenGenerator, TokenPayload } from "../../domain/interfaces/token-generator.interface"
import { IUserRepository } from "../../domain/interfaces/user-repository.interface"

export interface LoginUserPayload {
    email: string
    password: string
}

export class LoginUserUseCase {
    constructor(
        private readonly userRepository: IUserRepository,
        private readonly passwordHasher: IPasswordHasher,
        private readonly tokenGenerator: ITokenGenerator
    ) {}

    async execute(payload: LoginUserPayload) {
        const user = await this.userRepository.findByEmail(payload.email)
        if (!user) {
            throw new InvalidCredentialsError()
        }

        const isPasswordValid = await this.passwordHasher.compare(payload.password, user.props.password)
        if (!isPasswordValid) {
            throw new InvalidCredentialsError() // le même qu'au-dessus
        }

        const tokenPayload: TokenPayload = {
            userId: user.props.id,
            role: user.props.role,
            email: user.props.email,
        }

        // l'id, le rôle et l'email : jamais l'entité, qui contient le hash
        return { token: this.tokenGenerator.generate(tokenPayload), user: tokenPayload }
    }
}
