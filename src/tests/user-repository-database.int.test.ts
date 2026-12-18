import { User, UserProps } from "../domain/entities/user"
import { Role } from "../domain/enums/role.enum"
import { UserRepositoryDatabase } from "../infrastructure/repositories/user-repository-database"
import { startTestDatabase, TestDatabase } from "./utils/test-database"

describe("UserRepositoryDatabase", () => {
    let db: TestDatabase
    let repository: UserRepositoryDatabase

    const makeUser = (props: Partial<UserProps> = {}) => new User({
        id: "user-1",
        email: "alice@test.fr",
        password: "$2b$10$hash",
        firstname: "Alice",
        lastname: "Martin",
        role: Role.ORGANIZER,
        ...props,
    })

    beforeAll(async () => {
        db = await startTestDatabase()
    }, 60_000)

    afterAll(async () => {
        await db?.stop()
    })

    beforeEach(async () => {
        await db.clear()
        repository = new UserRepositoryDatabase(db.prisma)
    })

    describe("Scenario: save then findByEmail", () => {
        it("should return the saved user", async () => {
            const user = makeUser()
            expect(await repository.save(user)).toBe(user)
        })

        it("should find the same user, field by field", async () => {
            await repository.save(makeUser())

            const found = await repository.findByEmail("alice@test.fr")

            expect(found).toBeInstanceOf(User)
            expect(found!.props).toEqual(makeUser().props)
        })

        it.each([Role.ADMIN, Role.ORGANIZER, Role.PARTICIPANT])("should keep the role %p", async (role) => {
            await repository.save(makeUser({ role }))

            expect((await repository.findByEmail("alice@test.fr"))!.props.role).toEqual(role)
        })

        it("should find the right user among several", async () => {
            await repository.save(makeUser({ id: "user-1", email: "alice@test.fr" }))
            await repository.save(makeUser({ id: "user-2", email: "bob@test.fr" }))

            expect((await repository.findByEmail("bob@test.fr"))!.props.id).toEqual("user-2")
        })
    })

    describe("Scenario: unknown email", () => {
        it("should return null", async () => {
            expect(await repository.findByEmail("inconnu@test.fr")).toBeNull()
        })
    })

    describe("Scenario: database integrity", () => {
        it("should refuse a second user with the same email", async () => {
            await repository.save(makeUser({ id: "user-1" }))

            await expect(repository.save(makeUser({ id: "user-2" }))).rejects.toThrow()
        })
    })
})
