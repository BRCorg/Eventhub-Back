import { RegisterUserUseCase } from "../application/usecases/register-user.usecase"
import { Role } from "../domain/enums/role.enum"
import { EmailAlreadyUsedError } from "../domain/errors"
import { MemoryUserRepository } from "../infrastructure/repositories/memory-user-repository"
import { FakePasswordHasher } from "./utils/fake-password-hasher"
import { StaticIdGenerator } from "./utils/static-id-generator"

describe("Register user", () => {
    let userRepository: MemoryUserRepository
    let usecase: RegisterUserUseCase

    const validPayload = {
        email: "alice@test.fr",
        password: "motdepasse",
        firstname: "Alice",
        lastname: "Martin",
        role: Role.ORGANIZER,
    }

    beforeEach(() => {
        userRepository = new MemoryUserRepository()
        usecase = new RegisterUserUseCase(userRepository, new FakePasswordHasher(), new StaticIdGenerator("user-1"))
    })

    describe("Scenario: valid payload", () => {
        it("should return the ID of the created user", async () => {
            expect(await usecase.execute(validPayload)).toEqual("user-1")
        })

        it("should save the user with a hashed password, never the plain one", async () => {
            await usecase.execute(validPayload)
            const user = await userRepository.findByEmail("alice@test.fr")

            expect(user!.props).toEqual({
                id: "user-1",
                email: "alice@test.fr",
                password: "hashed-motdepasse",
                firstname: "Alice",
                lastname: "Martin",
                role: Role.ORGANIZER,
            })
        })
    })

    describe("Scenario: email already used", () => {
        it("should throw an error and keep only the first account", async () => {
            await usecase.execute(validPayload)

            await expect(usecase.execute({ ...validPayload, firstname: "Autre" }))
                .rejects.toThrow(new EmailAlreadyUsedError())
            expect(userRepository.users).toHaveLength(1)
            expect(userRepository.users[0].props.firstname).toEqual("Alice")
        })
    })
})
