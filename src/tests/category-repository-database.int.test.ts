import { CategoryRepositoryDatabase } from "../infrastructure/repositories/category-repository-database"
import { startTestDatabase, TestDatabase } from "./utils/test-database"

describe("CategoryRepositoryDatabase", () => {
    let db: TestDatabase
    let repository: CategoryRepositoryDatabase

    beforeAll(async () => {
        db = await startTestDatabase()
    }, 60_000)

    afterAll(async () => {
        await db?.stop()
    })

    beforeEach(async () => {
        await db.clear()
        await db.prisma.category.createMany({ data: [{ id: "tech", name: "Tech" }, { id: "music", name: "Musique" }] })
        repository = new CategoryRepositoryDatabase(db.prisma)
    })

    describe("Scenario: exists", () => {
        it.each(["tech", "music"])("should return true for the existing category %p", async (id) => {
            expect(await repository.exists(id)).toBe(true)
        })

        it("should return false for an unknown category", async () => {
            expect(await repository.exists("cooking")).toBe(false)
        })
    })
})
