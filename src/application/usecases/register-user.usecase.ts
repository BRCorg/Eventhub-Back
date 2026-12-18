import { User } from "../../domain/entities/user"
import { Role } from "../../domain/enums/role.enum"
import { EmailAlreadyUsedError } from "../../domain/errors"
import { IIdGenerator } from "../../domain/interfaces/id-generator.interface"
import { IPasswordHasher } from "../../domain/interfaces/password-hasher.interface"
import { IUserRepository } from "../../domain/interfaces/user-repository.interface"

export interface RegisterUserPayload {
    email: string
    password: string
    firstname: string
    lastname: string
    role: Role
}

export class RegisterUserUseCase {
    constructor(
        private readonly userRepository: IUserRepository,
        private readonly passwordHasher: IPasswordHasher,
        private readonly idGenerator: IIdGenerator
    ) {}

    async execute(payload: RegisterUserPayload) {
        const existingUser = await this.userRepository.findByEmail(payload.email)
        if (existingUser) {
            throw new EmailAlreadyUsedError()
        }

        const user = new User({
            id: this.idGenerator.generate(),
            email: payload.email,
            password: await this.passwordHasher.hash(payload.password),
            firstname: payload.firstname,
            lastname: payload.lastname,
            role: payload.role,
        })

        await this.userRepository.save(user)

        return user.props.id
    }
}
