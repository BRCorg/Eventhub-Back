import { UpdateEventUseCase } from "../application/usecases/update-event.usecase"
import { Role } from "../domain/enums/role.enum"
import { EventNotFoundError, ForbiddenError } from "../domain/errors"
import { MemoryCategoryRepository } from "../infrastructure/repositories/memory-category-repository"
import { MemoryEventRepository } from "../infrastructure/repositories/memory-event-repository"
import { FixedDateGenerator } from "./utils/fixed-date-generator"
import { makeEvent } from "./utils/make-event"

describe("Update event", () => {
    const now = new Date("2026-12-14T09:00:00.000Z")
    const original = makeEvent({ id: "event-1", organizerId: "alice" })

    let eventRepository: MemoryEventRepository
    let usecase: UpdateEventUseCase

    const changes = {
        title: "Meetup TypeScript (salle 2)",
        description: "Nouvelle description",
        startDate: new Date("2027-02-01T18:00:00.000Z"),
        venueId: "venue-2",
        capacity: 80,
        price: 15,
        categoryId: "music",
        imageUrl: "https://example.com/new.png",
    }
    const asAlice = { eventId: "event-1", requesterId: "alice", requesterRole: Role.ORGANIZER }

    beforeEach(async () => {
        eventRepository = new MemoryEventRepository()
        await eventRepository.save(original)
        usecase = new UpdateEventUseCase(eventRepository, new MemoryCategoryRepository(["tech", "music"]), new FixedDateGenerator(now))
    })

    const savedEvent = async () => (await eventRepository.findById("event-1"))!.props

    describe("Scenario: the organizer updates his event", () => {
        it("should save the new values", async () => {
            await usecase.execute({ ...asAlice, ...changes })

            expect(await savedEvent()).toMatchObject(changes)
        })

        it("should keep id, organizer and creation date, and set updatedAt to now", async () => {
            await usecase.execute({ ...asAlice, ...changes })

            expect(await savedEvent()).toMatchObject({
                id: "event-1",
                organizerId: "alice",
                createdAt: original.props.createdAt,
                updatedAt: now,
            })
        })

        it("should return the updated event", async () => {
            const event = await usecase.execute({ ...asAlice, ...changes })
            expect(event.props.title).toEqual("Meetup TypeScript (salle 2)")
        })

        it("should set price to 0 and imageUrl to null when not given", async () => {
            const { price, imageUrl, ...withoutOptional } = changes
            await usecase.execute({ ...asAlice, ...withoutOptional })

            expect(await savedEvent()).toMatchObject({ price: 0, imageUrl: null })
        })
    })

    describe("Scenario: an admin updates someone else's event", () => {
        it("should be allowed", async () => {
            await usecase.execute({ eventId: "event-1", requesterId: "admin-1", requesterRole: Role.ADMIN, ...changes })

            expect((await savedEvent()).title).toEqual(changes.title)
            expect((await savedEvent()).organizerId).toEqual("alice") // l'admin ne devient pas organisateur
        })
    })

    describe("Scenario: another organizer", () => {
        it("should throw an error and change nothing", async () => {
            await expect(usecase.execute({ eventId: "event-1", requesterId: "bob", requesterRole: Role.ORGANIZER, ...changes }))
                .rejects.toThrow(new ForbiddenError())
            expect(await savedEvent()).toEqual(original.props)
        })
    })

    describe("Scenario: unknown event", () => {
        it("should throw an error", async () => {
            await expect(usecase.execute({ ...asAlice, eventId: "inconnu", ...changes })).rejects.toThrow(new EventNotFoundError())
        })
    })

    // mêmes règles qu'à la création : on ne peut pas rendre un événement invalide en le modifiant
    describe("Scenario: business rule broken", () => {
        it.each([
            ["title", { title: "" }, "Le titre est requis"],
            ["start date", { startDate: new Date("2026-12-01T10:00:00.000Z") }, "La date de début doit être dans le futur"],
            ["capacity", { capacity: 0 }, "La capacité doit être d'au moins 1"],
            ["category", { categoryId: "cooking" }, "La catégorie n'existe pas"],
        ])("should refuse an invalid %s and change nothing", async (_field, invalid, message) => {
            await expect(usecase.execute({ ...asAlice, ...changes, ...invalid })).rejects.toThrow(message)
            expect(await savedEvent()).toEqual(original.props)
        })
    })
})
