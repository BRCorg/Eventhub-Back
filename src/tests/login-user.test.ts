import { LoginUserUseCase } from "../application/usecases/login-user.usecase"
import { User } from "../domain/entities/user"
import { Role } from "../domain/enums/role.enum"
import { InvalidCredentialsError } from "../domain/errors"
import { MemoryUserRepository } from "../infrastructure/repositories/memory-user-repository"
import { FakePasswordHasher } from "./utils/fake-password-hasher"
import { FakeTokenGenerator } from "./utils/fake-token-generator"

describe("Login user", () => {
    let usecase: LoginUserUseCase

    beforeEach(async () => {
        const userRepository = new MemoryUserRepository()
        await userRepository.save(new User({
            id: "user-1",
            email: "alice@test.fr",
            password: "hashed-motdepasse",
            firstname: "Alice",
            lastname: "Martin",
            role: Role.ORGANIZER,
        }))
        usecase = new LoginUserUseCase(userRepository, new FakePasswordHasher(), new FakeTokenGenerator())
    })

    describe("Scenario: valid credentials", () => {
        it("should return a token signed with the id, role and email", async () => {
            const { token } = await usecase.execute({ email: "alice@test.fr", password: "motdepasse" })

            expect(token).toEqual(`token-${JSON.stringify({ userId: "user-1", role: "organizer", email: "alice@test.fr" })}`)
        })

        it("should return the user without its password", async () => {
            const { user } = await usecase.execute({ email: "alice@test.fr", password: "motdepasse" })

            expect(user).toEqual({ userId: "user-1", role: "organizer", email: "alice@test.fr" })
        })
    })

    // même message dans les deux cas : on ne dit pas à un attaquant si l'email existe
    describe("Scenario: invalid credentials", () => {
        it("should throw an error for a wrong password", async () => {
            await expect(usecase.execute({ email: "alice@test.fr", password: "mauvais" }))
                .rejects.toThrow(new InvalidCredentialsError())
        })

        it("should throw the same error for an unknown email", async () => {
            await expect(usecase.execute({ email: "inconnu@test.fr", password: "motdepasse" }))
                .rejects.toThrow(new InvalidCredentialsError())
        })
    })
})
