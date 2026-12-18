import { Event, EventProps } from "../domain/entities/event"
import { EventRepositoryDatabase } from "../infrastructure/repositories/event-repository-database"
import { startTestDatabase, TestDatabase } from "./utils/test-database"

describe("EventRepositoryDatabase", () => {
    let db: TestDatabase
    let repository: EventRepositoryDatabase

    const makeEvent = (props: Partial<EventProps> = {}) => new Event({
        id: "event-1",
        title: "Meetup TypeScript",
        description: "Soirée de talks autour de TypeScript",
        startDate: new Date("2027-01-15T18:30:00.000Z"),
        venueId: "venue-1",
        capacity: 50,
        price: 12.5,
        organizerId: "alice",
        categoryId: "tech",
        imageUrl: "https://example.com/meetup.png",
        createdAt: new Date("2026-12-14T09:00:00.000Z"),
        updatedAt: new Date("2026-12-14T09:00:00.000Z"),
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
        // un événement pointe vers un organisateur et une catégorie qui doivent exister
        await db.prisma.user.create({ data: { id: "alice", email: "alice@test.fr", password: "hash", firstname: "Alice", lastname: "Martin", role: "organizer" } })
        await db.prisma.category.create({ data: { id: "tech", name: "Tech" } })
        repository = new EventRepositoryDatabase(db.prisma)
    })

    describe("Scenario: save then findById", () => {
        it("should return the saved event", async () => {
            const event = makeEvent()
            expect(await repository.save(event)).toBe(event)
        })

        it("should find the same event, field by field", async () => {
            await repository.save(makeEvent())

            const found = await repository.findById("event-1")

            expect(found).toBeInstanceOf(Event)
            expect(found!.props).toEqual(makeEvent().props)
        })

        it("should keep a null imageUrl as null", async () => {
            await repository.save(makeEvent({ imageUrl: null }))

            const found = await repository.findById("event-1")

            expect(found!.props.imageUrl).toBeNull()
        })

        it("should not overwrite another event", async () => {
            await repository.save(makeEvent({ id: "event-1", title: "Premier" }))
            await repository.save(makeEvent({ id: "event-2", title: "Second" }))

            expect((await repository.findById("event-1"))!.props.title).toEqual("Premier")
            expect((await repository.findById("event-2"))!.props.title).toEqual("Second")
        })
    })

    describe("Scenario: unknown id", () => {
        it("should return null", async () => {
            expect(await repository.findById("inconnu")).toBeNull()
        })
    })

    // dernière barrière si le use case était contourné
    describe("Scenario: database integrity", () => {
        it("should refuse an event whose category does not exist", async () => {
            await expect(repository.save(makeEvent({ categoryId: "cooking" }))).rejects.toThrow()
        })

        it("should refuse an event whose organizer does not exist", async () => {
            await expect(repository.save(makeEvent({ organizerId: "inconnu" }))).rejects.toThrow()
        })
    })

    describe("Scenario: findAll (pagination)", () => {
        // 25 événements, un par jour, enregistrés dans le désordre
        beforeEach(async () => {
            const days = Array.from({ length: 25 }, (_, i) => i).sort(() => Math.random() - 0.5)
            for (const day of days) {
                const n = String(day + 1).padStart(2, "0")
                await repository.save(makeEvent({ id: `event-${n}`, startDate: new Date(Date.UTC(2027, 0, day + 1)) }))
            }
        })

        it("should return one page sorted by start date, and the total", async () => {
            const { events, total } = await repository.findAll({ page: 1, limit: 3 })

            expect(events.map(e => e.props.id)).toEqual(["event-01", "event-02", "event-03"])
            expect(events[0]).toBeInstanceOf(Event)
            expect(total).toBe(25)
        })

        it("should return a partial last page", async () => {
            const { events } = await repository.findAll({ page: 3, limit: 10 })

            expect(events.map(e => e.props.id)).toEqual(["event-21", "event-22", "event-23", "event-24", "event-25"])
        })

        it("should give every event exactly once across the pages", async () => {
            const ids: string[] = []
            for (const page of [1, 2, 3]) {
                const { events } = await repository.findAll({ page, limit: 10 })
                ids.push(...events.map(e => e.props.id))
            }

            expect(new Set(ids).size).toBe(25)
        })

        // la plus grande page acceptée par le use case ne doit pas faire planter Prisma
        it("should return an empty page for the biggest page allowed", async () => {
            const { events, total } = await repository.findAll({ page: Number.MAX_SAFE_INTEGER, limit: 50 })

            expect(events).toEqual([])
            expect(total).toBe(25)
        })

        it("should break ties on the same start date with the id", async () => {
            await db.prisma.event.deleteMany()
            const sameDate = new Date("2027-03-01T20:00:00.000Z")
            for (const id of ["event-c", "event-a", "event-b"]) {
                await repository.save(makeEvent({ id, startDate: sameDate }))
            }

            const { events } = await repository.findAll({ page: 1, limit: 10 })

            expect(events.map(e => e.props.id)).toEqual(["event-a", "event-b", "event-c"])
        })
    })

    describe("Scenario: update", () => {
        it("should save every changed field and touch no other event", async () => {
            await repository.save(makeEvent({ id: "event-1" }))
            await repository.save(makeEvent({ id: "event-2", title: "Intact" }))
            const changed = makeEvent({
                id: "event-1",
                title: "Nouveau titre",
                description: "Nouvelle description",
                startDate: new Date("2027-06-01T10:00:00.000Z"),
                venueId: "venue-2",
                capacity: 80,
                price: 0,
                imageUrl: null,
                updatedAt: new Date("2026-12-20T10:00:00.000Z"),
            })

            await repository.update(changed)

            expect((await repository.findById("event-1"))!.props).toEqual(changed.props)
            expect((await repository.findById("event-2"))!.props.title).toEqual("Intact")
        })
    })

    describe("Scenario: delete", () => {
        it("should delete only this event", async () => {
            await repository.save(makeEvent({ id: "event-1" }))
            await repository.save(makeEvent({ id: "event-2" }))

            await repository.delete("event-1")

            expect(await repository.findById("event-1")).toBeNull()
            expect(await repository.findById("event-2")).not.toBeNull()
        })
    })
})
